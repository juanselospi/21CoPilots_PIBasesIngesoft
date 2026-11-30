import test from "node:test";
import assert from "node:assert/strict";

import { AdminService } from "./admin.service.js";
import { AdminRepository } from "./admin.repository.js";
import { hashearContrasena } from "./seguridad/contrasenas.js";
import { crearLimiteDeIntentos } from "./seguridad/limite-de-intentos.js";
import { BusDeEventos } from "../../shared/eventos/bus-de-eventos.js";
import { registrarSuscriptorDeBitacora } from "../../shared/bitacora/suscriptor-de-bitacora.js";
import { CredencialesInvalidas, DemasiadosIntentos } from "../../shared/errores/errores-de-dominio.js";
import { configuracion } from "../../configuracion.js";
import { crearPool } from "../../shared/db/pool.js";

const ANA = "ana@correo.test";
const CONTRASENA = "Cliente123!";
const IP = "10.0.0.7";

async function crearEscenario({ guardar } = {}) {
  const usuarios = new Map([
    [ANA, { correo: ANA, nombre: "Ana", rol: "cliente", contrasenaHash: await hashearContrasena(CONTRASENA) }],
    ["ex@dchobbies.test", { correo: "ex@dchobbies.test", nombre: "Ex", rol: null, contrasenaHash: await hashearContrasena(CONTRASENA) }],
  ]);
  const sesiones = new Map();
  const repositorio = {
    buscarUsuarioPorCorreo: async (correo) => usuarios.get(correo) ?? null,
    borrarSesionesVencidas: async () => {},
    crearSesion: async ({ correoUsuario, tokenHash }) => sesiones.set(tokenHash, correoUsuario),
    borrarSesion: async (tokenHash) => {
      const correo = sesiones.get(tokenHash) ?? null;
      sesiones.delete(tokenHash);
      return correo;
    },
  };

  const bus = new BusDeEventos();
  const guardados = [];
  registrarSuscriptorDeBitacora(bus, { guardar: guardar ?? (async (registro) => guardados.push(registro)) });
  const servicio = new AdminService({
    repositorio,
    busDeEventos: bus,
    limiteDeIntentos: crearLimiteDeIntentos({ maximo: 3 }),
  });
  // La bitácora se guarda sin esperarla: se le da un momento antes de revisar
  const esperarBitacora = () => new Promise((resolver) => setTimeout(resolver, 10));
  return { servicio, guardados, esperarBitacora };
}

test("HU-28: la contraseña incorrecta de un usuario válido queda en la bitácora con su correo, la IP y el motivo", async () => {
  const { servicio, guardados, esperarBitacora } = await crearEscenario();

  await assert.rejects(servicio.iniciarSesion({ correo: " Ana@Correo.test ", contrasena: "Mala123!", ip: IP }), CredencialesInvalidas);
  await esperarBitacora();

  assert.deepEqual(guardados, [
    {
      correoUsuario: ANA,
      correoIntentado: null,
      ip: IP,
      evento: "inicio_sesion_fallido",
      entidad: "sesion",
      entidadId: null,
      valorAnterior: null,
      valorNuevo: { motivo: "contrasena_incorrecta" },
    },
  ]);
  // Nunca la contraseña escrita, ni la correcta
  assert.ok(!JSON.stringify(guardados).includes("Mala123!"));
});

test("HU-28: un correo sin cuenta y una cuenta sin acceso tienen su propio motivo y responden lo mismo", async () => {
  const { servicio, guardados, esperarBitacora } = await crearEscenario();

  const sinCuenta = await servicio.iniciarSesion({ correo: "nadie@correo.test", contrasena: CONTRASENA, ip: IP }).catch((e) => e);
  const sinAcceso = await servicio.iniciarSesion({ correo: "ex@dchobbies.test", contrasena: CONTRASENA, ip: IP }).catch((e) => e);
  await esperarBitacora();

  // La respuesta no dice cuál de los dos fue
  assert.ok(sinCuenta instanceof CredencialesInvalidas && sinAcceso instanceof CredencialesInvalidas);
  assert.equal(sinCuenta.message, sinAcceso.message);

  assert.deepEqual(
    guardados.map(({ correoUsuario, correoIntentado, valorNuevo }) => [correoUsuario, correoIntentado, valorNuevo.motivo]),
    [
      [null, "nadie@correo.test", "correo_sin_cuenta"],
      ["ex@dchobbies.test", null, "cuenta_sin_acceso"],
    ]
  );
});

test("HU-28: el intento que llega al máximo registra el bloqueo, y los que siguen van aparte", async () => {
  const { servicio, guardados, esperarBitacora } = await crearEscenario();
  const intentar = (contrasena) => servicio.iniciarSesion({ correo: ANA, contrasena, ip: IP }).catch((e) => e);

  await intentar("Mala1!");
  await intentar("Mala2!");
  assert.ok((await intentar("Mala3!")) instanceof DemasiadosIntentos);
  // Durante el bloqueo, ni con la contraseña correcta
  assert.ok((await intentar(CONTRASENA)) instanceof DemasiadosIntentos);
  await esperarBitacora();

  assert.deepEqual(
    guardados.map(({ evento, valorNuevo }) => [evento, valorNuevo.motivo ?? null]),
    [
      ["inicio_sesion_fallido", "contrasena_incorrecta"],
      ["inicio_sesion_fallido", "contrasena_incorrecta"],
      ["inicio_sesion_fallido", "contrasena_incorrecta"],
      ["inicio_sesion_bloqueado", null],
      ["inicio_sesion_fallido", "durante_el_bloqueo"],
    ]
  );
  assert.ok(guardados[3].valorNuevo.segundos > 0);
  // Durante el bloqueo no se revisa la contraseña, pero igual se sabe si el correo tiene cuenta
  assert.equal(guardados[4].correoUsuario, ANA);
});

test("HU-28: entrar y salir quedan en la bitácora con el rol y la IP", async () => {
  const { servicio, guardados, esperarBitacora } = await crearEscenario();

  const { token } = await servicio.iniciarSesion({ correo: ANA, contrasena: CONTRASENA, ip: IP });
  await servicio.cerrarSesion(token, { ip: IP });
  // Cerrar otra vez una sesión que ya no existe no registra nada
  await servicio.cerrarSesion(token, { ip: IP });
  await esperarBitacora();

  assert.deepEqual(
    guardados.map(({ evento, correoUsuario, ip, valorNuevo }) => [evento, correoUsuario, ip, valorNuevo]),
    [
      ["inicio_sesion", ANA, IP, { rol: "cliente" }],
      ["cierre_sesion", ANA, IP, null],
    ]
  );
});

test("HU-28: la respuesta no espera a que se guarde la bitácora", async () => {
  // Una bitácora que nunca termina de guardar
  const { servicio } = await crearEscenario({ guardar: () => new Promise(() => {}) });

  await assert.rejects(servicio.iniciarSesion({ correo: ANA, contrasena: "Mala123!", ip: IP }), CredencialesInvalidas);
  const { token } = await servicio.iniciarSesion({ correo: ANA, contrasena: CONTRASENA, ip: IP });
  assert.ok(token);
});

// Contra la base de datos real: el registro con correo intentado e IP cabe en la tabla (026)

test("HU-28 en la base: un intento sin cuenta se guarda con su correo, la IP y la categoría sesión", async (t) => {
  const pool = crearPool(configuracion.baseDeDatos);
  let cliente;
  try {
    cliente = await pool.connect();
  } catch {
    await pool.end();
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
    return;
  }

  await cliente.query("BEGIN");
  try {
    const repositorio = new AdminRepository({ pool: cliente });
    await repositorio.registrarEnBitacora({
      correoUsuario: null,
      correoIntentado: "nadie-de-prueba@correo.test",
      ip: IP,
      evento: "inicio_sesion_fallido",
      entidad: "sesion",
      entidadId: null,
      valorAnterior: null,
      valorNuevo: { motivo: "correo_sin_cuenta" },
    });

    const { registros } = await repositorio.listarBitacora({
      correoUsuario: "nadie-de-prueba@correo.test",
      limite: 25,
      pagina: 0,
    });
    assert.equal(registros.length, 1);
    assert.equal(registros[0].correoUsuario, null);
    assert.equal(registros[0].correoIntentado, "nadie-de-prueba@correo.test");
    assert.equal(registros[0].categoria, "sesion");
    assert.deepEqual(registros[0].valorNuevo, { motivo: "correo_sin_cuenta" });
  } finally {
    await cliente.query("ROLLBACK");
    cliente.release();
    await pool.end();
  }
});

test("HU-28: importar la hoja de productos deja el resumen en la bitácora con quién la importó", async () => {
  const publicados = [];
  const servicio = new AdminService({
    repositorio: {},
    busDeEventos: { publicar: async (evento, datos) => publicados.push({ evento, datos }) },
    importacionDeExcel: {
      importar: async () => ({ leidas: 3, importadas: 1, actualizadas: 1, rechazadas: [{ linea: 4, fila: {}, motivos: ["Sin código"] }] }),
    },
  });

  await servicio.importarCatalogo(Buffer.from("hoja"), { responsable: "admin@dchobbies.test" });

  assert.deepEqual(publicados, [
    {
      evento: "productos_importados",
      datos: {
        correoUsuario: "admin@dchobbies.test",
        entidad: "importacion",
        entidadId: null,
        valorAnterior: null,
        valorNuevo: { leidas: 3, importadas: 1, actualizadas: 1, rechazadas: 1 },
      },
    },
  ]);
});
