import test from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { crearRutasDeAdmin } from "./modules/admin/admin.routes.js";
import { crearRutasDeCatalogo } from "./modules/catalogo/catalogo.routes.js";
import { crearRutasDeClientes } from "./modules/clientes/clientes.routes.js";
import { crearRutasDeInventario } from "./modules/inventario/inventario.routes.js";
import { crearRutasDePedidos } from "./modules/pedidos/pedidos.routes.js";
import { crearRutasDeReportes } from "./modules/reportes/reportes.routes.js";
import { exigirSesion } from "./shared/http/autenticacion.js";
import { crearExigirPropietario, crearExigirRol, ROLES } from "./shared/http/autorizacion-por-rol.js";
import { manejadorDeErrores } from "./shared/http/manejador-de-errores.js";
import { EVENTOS } from "./shared/eventos/eventos-de-dominio.js";

// Lo único que el auditor puede usar además de lo público: leer la bitácora
// y los reportes (con la lista de familias de su filtro), y su propia sesión y contraseña.
const PERMITIDAS_AL_AUDITOR = new Set([
  "GET /api/admin/bitacora",
  "GET /api/reportes/",
  "GET /api/reportes/:clave",
  "GET /api/catalogo/admin/familias",
  "GET /api/admin/sesion",
  "PATCH /api/admin/contrasena",
]);

const VALORES_DE_EJEMPLO = { correo: "ana%40correo.test", numCarrito: "1", sku: "LEG-001" };

// Cualquier método del controlador responde 200: así lo único que decide es el candado
const controladorDePrueba = new Proxy({}, { get: () => (_peticion, respuesta) => respuesta.json({ datos: null }) });
const dejarPasar = (_peticion, _respuesta, siguiente) => siguiente();

function armarAplicacion() {
  const denegados = [];
  const bus = { publicar: async (evento, datos) => denegados.push([evento, datos]) };
  const exigirRol = crearExigirRol(bus);
  const modulos = [
    ["/api/admin", crearRutasDeAdmin(controladorDePrueba, { exigirRol, exigirPropietario: crearExigirPropietario(bus), recibirExcel: dejarPasar })],
    ["/api/catalogo", crearRutasDeCatalogo(controladorDePrueba, { exigirRol })],
    ["/api/clientes", crearRutasDeClientes(controladorDePrueba, { exigirSesion, exigirRol })],
    ["/api/inventario", crearRutasDeInventario(controladorDePrueba, { exigirRol })],
    ["/api/pedidos", crearRutasDePedidos(controladorDePrueba, { exigirRol })],
    ["/api/reportes", crearRutasDeReportes(controladorDePrueba, { exigirRol })],
  ];

  const aplicacion = express();
  aplicacion.use(express.json());
  aplicacion.use((peticion, _respuesta, siguiente) => {
    const rol = peticion.get("x-rol");
    peticion.usuario = rol ? { correo: `${rol}@prueba.test`, nombre: rol, rol, esPropietario: false } : null;
    siguiente();
  });
  for (const [base, rutas] of modulos) aplicacion.use(base, rutas);
  aplicacion.use(manejadorDeErrores);

  // Todas las rutas declaradas, con su método, para recorrerlas sin listarlas a mano
  const declaradas = modulos.flatMap(([base, rutas]) =>
    rutas.stack
      .filter((capa) => capa.route)
      .flatMap((capa) => Object.keys(capa.route.methods).map((metodo) => ({ metodo: metodo.toUpperCase(), ruta: base + capa.route.path })))
  );
  return { aplicacion, declaradas, denegados };
}

async function levantar(t) {
  const { aplicacion, declaradas, denegados } = armarAplicacion();
  const servidor = aplicacion.listen(0);
  await new Promise((resolver) => servidor.once("listening", resolver));
  t.after(() => new Promise((resolver) => servidor.close(resolver)));

  const base = `http://localhost:${servidor.address().port}`;
  const pedir = async ({ metodo, ruta }, rol) => {
    const url = ruta.replace(/:(\w+)/g, (_todo, nombre) => VALORES_DE_EJEMPLO[nombre] ?? "x");
    const respuesta = await fetch(`${base}${url}`, {
      method: metodo,
      headers: { "content-type": "application/json", ...(rol ? { "x-rol": rol } : {}) },
      body: metodo === "GET" ? undefined : "{}",
    });
    return respuesta.status;
  };
  return { declaradas, denegados, pedir };
}

test("el auditor recibe 403 en todo lo del panel que no sea leer la bitácora y los reportes", async (t) => {
  const { declaradas, denegados, pedir } = await levantar(t);
  const protegidas = [];
  for (const ruta of declaradas) {
    if ((await pedir(ruta)) === 401) protegidas.push(ruta);
  }
  // Si la prueba dejara de encontrar rutas protegidas, no estaría revisando nada
  assert.ok(protegidas.length > 30, `solo se encontraron ${protegidas.length} rutas protegidas`);

  const malas = [];
  for (const ruta of protegidas) {
    const clave = `${ruta.metodo} ${ruta.ruta}`;
    const esperado = PERMITIDAS_AL_AUDITOR.has(clave) ? 200 : 403;
    const estado = await pedir(ruta, ROLES.AUDITOR);
    if (estado !== esperado) malas.push(`${clave}: ${estado} en vez de ${esperado}`);
  }
  assert.deepEqual(malas, []);

  // Cada intento queda en la bitácora con el correo del auditor
  const intentos = denegados.filter(([evento, datos]) => evento === EVENTOS.ACCESO_DENEGADO && datos.correoUsuario === "auditor@prueba.test");
  assert.equal(intentos.length, protegidas.length - PERMITIDAS_AL_AUDITOR.size);
});

test("sin sesión, la bitácora y los reportes responden 401 y un cliente recibe 403", async (t) => {
  const { pedir } = await levantar(t);

  for (const ruta of ["/api/admin/bitacora", "/api/reportes/", "/api/reportes/ventas-por-cliente"]) {
    assert.equal(await pedir({ metodo: "GET", ruta }), 401, ruta);
    assert.equal(await pedir({ metodo: "GET", ruta }, ROLES.CLIENTE), 403, ruta);
    assert.equal(await pedir({ metodo: "GET", ruta }, ROLES.ADMINISTRADOR), 200, ruta);
  }
});

test("crear, listar y desactivar auditores es solo del propietario", async (t) => {
  const { pedir } = await levantar(t);

  for (const ruta of [
    { metodo: "POST", ruta: "/api/admin/auditores" },
    { metodo: "GET", ruta: "/api/admin/auditores" },
    { metodo: "PATCH", ruta: "/api/admin/auditores/:correo/activo" },
  ]) {
    assert.equal(await pedir(ruta), 401);
    // Un empleado es administrador pero no propietario
    assert.equal(await pedir(ruta, ROLES.ADMINISTRADOR), 403);
    assert.equal(await pedir(ruta, ROLES.AUDITOR), 403);
  }
});
