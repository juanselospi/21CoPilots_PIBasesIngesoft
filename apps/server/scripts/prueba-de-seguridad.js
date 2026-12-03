/**
 * Prueba de seguridad contra el servidor levantado, con las cuentas de la
 * semilla y sesiones de verdad, igual que el navegador:
 *   1. un cliente con sesion recibe 403 en el menu y en cada reporte
 *   2. el auditor recibe 403 en todo lo del panel menos la bitacora y los
 *      reportes, y cada intento queda en la bitacora
 *   3. una contrasena fallida de un usuario que existe queda en la bitacora,
 *      sin la contrasena
 *
 * Con el servidor corriendo en otra terminal: npm run prueba:seguridad
 * (URL_DEL_SERVIDOR cambia a donde pega, por defecto http://localhost:3000)
 *
 * Solo manda peticiones que el servidor tiene que rechazar, asi que no cambia
 * datos. El paso 3 si le suma un intento fallido al correo del cliente.
 */

import { crearRutasDeAdmin } from "../modules/admin/admin.routes.js";
import { crearRutasDeCatalogo } from "../modules/catalogo/catalogo.routes.js";
import { crearRutasDeClientes } from "../modules/clientes/clientes.routes.js";
import { crearRutasDeInventario } from "../modules/inventario/inventario.routes.js";
import { crearRutasDePedidos } from "../modules/pedidos/pedidos.routes.js";
import { crearRutasDeReportes } from "../modules/reportes/reportes.routes.js";
import { exigirSesion } from "../shared/http/autenticacion.js";
import { crearExigirPropietario, crearExigirRol } from "../shared/http/autorizacion-por-rol.js";
import { EVENTOS } from "../shared/eventos/eventos-de-dominio.js";

const BASE = (process.env.URL_DEL_SERVIDOR ?? "http://localhost:3000").replace(/\/$/, "");

const CUENTAS = {
  administrador: { correo: "admin@dchobbies.test", contrasena: "Admin123!" },
  auditor: { correo: "auditor@dchobbies.test", contrasena: "Auditor123!" },
  cliente: { correo: "cliente@correo.test", contrasena: "Cliente123!" },
};
const CONTRASENA_MALA = "NoEsLaClave-2026";

// Lo mismo que rutas-del-auditor.test.js: lo unico del panel que el auditor puede usar
const PERMITIDAS_AL_AUDITOR = new Set([
  "GET /api/admin/bitacora",
  "GET /api/reportes/",
  "GET /api/reportes/:clave",
  "GET /api/catalogo/admin/familias",
  "GET /api/admin/sesion",
  "PATCH /api/admin/contrasena",
]);
const VALORES_DE_EJEMPLO = { correo: "cliente%40correo.test", numCarrito: "1", sku: "VDJ-002", clave: "ventas-por-cliente" };

const resultados = [];
const anotar = (caso, esperado, obtenido) => {
  const bien = esperado === obtenido;
  resultados.push(bien);
  console.log(`${bien ? "OK   " : "FALLA"}  ${caso}: ${obtenido}${bien ? "" : ` (se esperaba ${esperado})`}`);
};

// Se sacan de los mismos archivos de rutas que monta el servidor, asi una ruta nueva entra sola
function rutasDeclaradas() {
  const nada = new Proxy({}, { get: () => () => {} });
  const dejarPasar = (_peticion, _respuesta, siguiente) => siguiente();
  const bus = { publicar: async () => {} };
  const exigirRol = crearExigirRol(bus);
  const modulos = [
    ["/api/admin", crearRutasDeAdmin(nada, { exigirRol, exigirPropietario: crearExigirPropietario(bus), recibirExcel: dejarPasar })],
    ["/api/catalogo", crearRutasDeCatalogo(nada, { exigirRol })],
    ["/api/clientes", crearRutasDeClientes(nada, { exigirSesion, exigirRol })],
    ["/api/inventario", crearRutasDeInventario(nada, { exigirRol })],
    ["/api/pedidos", crearRutasDePedidos(nada, { exigirRol })],
    ["/api/reportes", crearRutasDeReportes(nada, { exigirRol })],
  ];
  return modulos.flatMap(([base, rutas]) =>
    rutas.stack
      .filter((capa) => capa.route)
      .flatMap((capa) => Object.keys(capa.route.methods).map((metodo) => ({ metodo: metodo.toUpperCase(), ruta: base + capa.route.path })))
  );
}

async function pedir(metodo, ruta, cookie, cuerpo) {
  const url = ruta.replace(/:(\w+)/g, (_todo, nombre) => VALORES_DE_EJEMPLO[nombre] ?? "x");
  const respuesta = await fetch(BASE + url, {
    method: metodo,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: metodo === "GET" || metodo === "DELETE" ? undefined : JSON.stringify(cuerpo ?? {}),
  });
  const texto = await respuesta.text();
  return { estado: respuesta.status, json: texto ? JSON.parse(texto) : null, respuesta };
}

async function entrar({ correo, contrasena }) {
  const { estado, respuesta } = await pedir("POST", "/api/admin/sesion", null, { correo, contrasena });
  if (estado !== 201) throw new Error(`No se pudo entrar con ${correo} (${estado}). Corrio npm run db:reset?`);
  return respuesta.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
}

const bitacora = async (cookie, filtros = {}) =>
  (await pedir("GET", `/api/admin/bitacora?${new URLSearchParams({ limite: "100", ...filtros })}`, cookie)).json;

const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" });
const periodo = `desde=${hoy.slice(0, 8)}01&hasta=${hoy}`;

const sesion = {
  administrador: await entrar(CUENTAS.administrador),
  auditor: await entrar(CUENTAS.auditor),
  cliente: await entrar(CUENTAS.cliente),
};
console.log(`Servidor: ${BASE}\n`);

console.log("1. Cliente con sesion en los reportes");
const { json: menu } = await pedir("GET", "/api/reportes/", sesion.administrador);
const rutasDeReportes = ["/api/reportes/", ...menu.datos.map(({ clave }) => `/api/reportes/${clave}?${periodo}`), "/api/admin/bitacora"];
for (const ruta of rutasDeReportes) {
  anotar(`cliente  GET ${ruta}`, 403, (await pedir("GET", ruta, sesion.cliente)).estado);
  // El mismo pedido con el administrador tiene que pasar, si no el 403 no prueba nada
  anotar(`admin    GET ${ruta}`, 200, (await pedir("GET", ruta, sesion.administrador)).estado);
}

console.log("\n2. Auditor en todo lo del panel");
const protegidas = [];
for (const ruta of rutasDeclaradas()) {
  if ((await pedir(ruta.metodo, ruta.ruta)).estado === 401) protegidas.push(ruta);
}
const filtroDenegados = { evento: EVENTOS.ACCESO_DENEGADO, correo: CUENTAS.auditor.correo, desde: hoy };
const denegadosAntes = (await bitacora(sesion.administrador, filtroDenegados)).meta.total;
let rechazos = 0;
for (const { metodo, ruta } of protegidas) {
  const clave = `${metodo} ${ruta}`;
  // Cambiar la contrasena le toca, pero con {} solo daria 400
  if (clave === "PATCH /api/admin/contrasena") continue;
  const esperado = PERMITIDAS_AL_AUDITOR.has(clave) ? 200 : 403;
  const conPeriodo = ruta === "/api/reportes/:clave" ? `${ruta}?${periodo}` : ruta;
  const { estado } = await pedir(metodo, conPeriodo, sesion.auditor);
  if (estado === 403) rechazos++;
  anotar(`auditor  ${clave}`, esperado, estado);
}
const denegadosDespues = (await bitacora(sesion.administrador, filtroDenegados)).meta.total;
anotar(`bitacora acceso_denegado del auditor (${rechazos} rechazos)`, rechazos, denegadosDespues - denegadosAntes);

console.log("\n3. Contrasena fallida de un usuario que existe");
const antes = (await bitacora(sesion.administrador)).meta.total;
anotar(`login    ${CUENTAS.cliente.correo} con contrasena mala`, 401, (await pedir("POST", "/api/admin/sesion", null, { correo: CUENTAS.cliente.correo, contrasena: CONTRASENA_MALA })).estado);
// El servidor guarda el intento sin esperarlo, para responder igual de rápido exista o no la cuenta;
// por eso se le da hasta un segundo antes de leer la bitácora
let despues = await bitacora(sesion.administrador);
for (let espera = 0; espera < 10 && despues.meta.total === antes; espera++) {
  await new Promise((resolver) => setTimeout(resolver, 100));
  despues = await bitacora(sesion.administrador);
}
const nuevos = despues.datos.slice(0, despues.meta.total - antes);
const delIntento = nuevos.filter((registro) => JSON.stringify(registro).includes(CUENTAS.cliente.correo));
anotar("bitacora registros nuevos con el correo del cliente", 1, delIntento.length);
anotar("bitacora la contrasena no aparece", false, JSON.stringify(nuevos).includes(CONTRASENA_MALA));
if (delIntento.length > 0) console.log(`         ${JSON.stringify(delIntento[0])}`);

const fallas = resultados.filter((bien) => !bien).length;
console.log(`\n${resultados.length - fallas} de ${resultados.length} casos bien${fallas ? `, ${fallas} con falla` : ""}.`);
process.exitCode = fallas ? 1 : 0;
