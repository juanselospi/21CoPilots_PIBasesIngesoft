import test from "node:test";
import assert from "node:assert/strict";

import { AdminService } from "./admin.service.js";
import { verificarContrasena } from "./seguridad/contrasenas.js";
import { DatoDuplicado, EntradaInvalida, RecursoNoEncontrado } from "../../shared/errores/errores-de-dominio.js";
import { EVENTOS } from "../../shared/eventos/eventos-de-dominio.js";

const DUENO = "admin@dchobbies.test";
const AUDITORA = { nombre: "Rosa Mora", correo: " Rosa@Auditoria.test ", contrasena: "Auditora1!" };

function crearEscenario() {
  const auditores = new Map();
  const usuarios = new Set([DUENO, "cliente@correo.test"]);
  const hashes = new Map();
  const sesionesCerradas = [];
  const eventos = [];

  const repositorio = {
    crearAuditor: async ({ nombre, correo, contrasenaHash, creadoPor }) => {
      if (usuarios.has(correo)) return false;
      usuarios.add(correo);
      hashes.set(correo, contrasenaHash);
      auditores.set(correo, { correo, nombre, activo: true, creadoPor });
      return true;
    },
    listarAuditores: async () => [...auditores.values()],
    buscarAuditor: async (correo) => (auditores.has(correo) ? { ...auditores.get(correo) } : null),
    cambiarActivoDeAuditor: async (correo, activo) => {
      auditores.get(correo).activo = activo;
      if (!activo) sesionesCerradas.push(correo);
    },
  };
  const servicio = new AdminService({
    repositorio,
    busDeEventos: { publicar: async (evento, datos) => eventos.push([evento, datos]) },
  });
  return { servicio, hashes, sesionesCerradas, eventos };
}

test("el propietario crea un auditor con la contraseña guardada como hash y queda en la bitácora", async () => {
  const { servicio, hashes, eventos } = crearEscenario();

  const cuenta = await servicio.crearAuditor(AUDITORA, { responsable: DUENO });

  assert.deepEqual(cuenta, { correo: "rosa@auditoria.test", nombre: "Rosa Mora", activo: true, creadoPor: DUENO });
  assert.equal(await verificarContrasena("Auditora1!", hashes.get("rosa@auditoria.test")), true);
  assert.deepEqual(eventos[0], [
    EVENTOS.AUDITOR_CREADO,
    {
      correoUsuario: DUENO,
      entidad: "auditor",
      entidadId: "rosa@auditoria.test",
      valorAnterior: null,
      valorNuevo: { nombre: "Rosa Mora", activo: true },
    },
  ]);
  assert.deepEqual((await servicio.listarAuditores()).map((c) => c.correo), ["rosa@auditoria.test"]);
});

test("la cuenta del auditor sigue la política de contraseñas y no repite un correo", async () => {
  const { servicio } = crearEscenario();

  await assert.rejects(
    servicio.crearAuditor({ ...AUDITORA, contrasena: "corta" }, { responsable: DUENO }),
    (error) => error instanceof EntradaInvalida && error.detalles.campos.includes("contrasena")
  );
  await assert.rejects(servicio.crearAuditor({ ...AUDITORA, correo: "cliente@correo.test" }, { responsable: DUENO }), DatoDuplicado);
});

test("desactivar un auditor cierra sus sesiones; un correo que no es auditor no se encuentra", async () => {
  const { servicio, sesionesCerradas, eventos } = crearEscenario();
  await servicio.crearAuditor(AUDITORA, { responsable: DUENO });

  const cuenta = await servicio.cambiarActivoDeAuditor("ROSA@auditoria.test", { activo: false }, { responsable: DUENO });

  assert.equal(cuenta.activo, false);
  assert.deepEqual(sesionesCerradas, ["rosa@auditoria.test"]);
  assert.equal(eventos.at(-1)[0], EVENTOS.ESTADO_DE_AUDITOR_CAMBIADO);
  // El mismo estado otra vez no publica nada
  await servicio.cambiarActivoDeAuditor("rosa@auditoria.test", { activo: false }, { responsable: DUENO });
  assert.equal(eventos.length, 2);
  await assert.rejects(
    servicio.cambiarActivoDeAuditor(DUENO, { activo: false }, { responsable: DUENO }),
    RecursoNoEncontrado
  );
});
