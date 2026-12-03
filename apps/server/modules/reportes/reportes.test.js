import test from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { ReportesService } from "./reportes.service.js";
import { ReportesController } from "./reportes.controller.js";
import { crearRutasDeReportes } from "./reportes.routes.js";
import { FILTROS, validarConsultaDeReporte } from "./validar-consulta-de-reporte.js";
import { crearExigirRol, ROLES } from "../../shared/http/autorizacion-por-rol.js";
import { manejadorDeErrores } from "../../shared/http/manejador-de-errores.js";
import { EntradaInvalida, RecursoNoEncontrado } from "../../shared/errores/errores-de-dominio.js";
import { EVENTOS } from "../../shared/eventos/eventos-de-dominio.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

const camposConProblemas = (consulta, filtros = []) => {
  try {
    validarConsultaDeReporte(consulta, filtros);
    return [];
  } catch (error) {
    assert.ok(error instanceof EntradaInvalida);
    return [...new Set(error.detalles.campos)];
  }
};

// Un reporte de prueba: lo que llega a consultar sirve para revisar los filtros
function crearReportes() {
  const consultas = [];
  const reporte = {
    clave: "ventas-de-prueba",
    titulo: "Ventas de prueba",
    filtros: [FILTROS.familia, FILTROS.top],
    consultar: async (_repositorio, filtros) => {
      consultas.push(filtros);
      return filtros.familia === "Vacía"
        ? { filas: [] }
        : { filas: [{ familia: "Legos", monto: 120.5 }], totales: { monto: 120.5 } };
    },
  };
  return { reportes: [reporte], consultas };
}

test("el período es obligatorio y tiene que ser un rango válido", () => {
  assert.deepEqual(camposConProblemas({}), ["desde", "hasta"]);
  assert.deepEqual(camposConProblemas({ desde: "2026-02-30", hasta: "ayer" }), ["desde", "hasta"]);
  assert.deepEqual(camposConProblemas({ desde: "2026-11-30", hasta: "2026-11-01" }), ["desde", "hasta"]);
  assert.deepEqual(validarConsultaDeReporte(PERIODO), PERIODO);
  // Un solo día también es un período
  assert.deepEqual(camposConProblemas({ desde: "2026-11-15", hasta: "2026-11-15" }), []);
});

test("cada reporte acepta solo sus filtros y los normaliza", () => {
  const filtros = validarConsultaDeReporte(
    { ...PERIODO, familia: " Legos ", producto: "leg-001", cliente: "Ana@Correo.test", top: "5", agrupacion: "MES", canal: "WhatsApp", usuario: "Empleado@DCHobbies.test" },
    Object.values(FILTROS)
  );

  assert.deepEqual(filtros, {
    ...PERIODO,
    familia: "Legos",
    producto: "LEG-001",
    cliente: "ana@correo.test",
    usuario: "empleado@dchobbies.test",
    top: 5,
    agrupacion: "mes",
    canal: "whatsapp",
  });
  // Un filtro que el reporte no usa se rechaza para que no parezca aplicado
  assert.deepEqual(camposConProblemas({ ...PERIODO, cliente: "ana@correo.test" }, [FILTROS.familia]), ["cliente"]);
  assert.deepEqual(
    camposConProblemas({ ...PERIODO, top: "0", agrupacion: "año", cliente: "ana" }, [FILTROS.top, FILTROS.agrupacion, FILTROS.cliente]),
    ["cliente", "top", "agrupacion"]
  );
  assert.deepEqual(camposConProblemas({ ...PERIODO, canal: "correo" }, [FILTROS.canal]), ["canal"]);
  assert.deepEqual(camposConProblemas({ ...PERIODO, usuario: "empleado" }, [FILTROS.usuario]), ["usuario"]);
  // Sin agrupación se agrupa por día
  assert.equal(validarConsultaDeReporte(PERIODO, [FILTROS.agrupacion]).agrupacion, "dia");
});

test("sin datos el reporte responde la lista vacía con un mensaje, no un error", async () => {
  const { reportes } = crearReportes();
  const servicio = new ReportesService({ repositorio: {}, reportes });

  const vacio = await servicio.generar("ventas-de-prueba", { ...PERIODO, familia: "Vacía" });
  assert.deepEqual(vacio.filas, []);
  assert.equal(vacio.mensaje, "No hay ventas entre el 01/11/2026 y el 30/11/2026 con los filtros elegidos.");

  const unDia = await servicio.generar("ventas-de-prueba", { desde: "2026-11-15", hasta: "2026-11-15", familia: "Vacía" });
  assert.equal(unDia.mensaje, "No hay ventas el 15/11/2026 con los filtros elegidos.");

  const conDatos = await servicio.generar("ventas-de-prueba", PERIODO);
  assert.equal(conDatos.mensaje, null);
  await assert.rejects(servicio.generar("no-existe", PERIODO), RecursoNoEncontrado);
});

async function levantarServidor() {
  const { reportes, consultas } = crearReportes();
  const denegados = [];
  const aplicacion = express();
  aplicacion.use((peticion, _respuesta, siguiente) => {
    const rol = peticion.get("x-rol");
    peticion.usuario = rol ? { correo: `${rol}@prueba.test`, rol } : null;
    siguiente();
  });
  const controlador = new ReportesController({ servicio: new ReportesService({ repositorio: {}, reportes }) });
  aplicacion.use(
    "/api/reportes",
    crearRutasDeReportes(controlador, { exigirRol: crearExigirRol({ publicar: async (evento, datos) => denegados.push([evento, datos]) }) })
  );
  aplicacion.use(manejadorDeErrores);

  const servidor = aplicacion.listen(0);
  await new Promise((resolver) => servidor.once("listening", resolver));
  const base = `http://localhost:${servidor.address().port}/api/reportes`;
  const pedir = async (ruta, rol) => {
    const respuesta = await fetch(`${base}${ruta}`, { headers: rol ? { "x-rol": rol } : {} });
    return { estado: respuesta.status, cuerpo: await respuesta.json() };
  };
  return { pedir, consultas, denegados, cerrar: () => new Promise((resolver) => servidor.close(resolver)) };
}

test("los reportes son solo del administrador: visitante 401, cliente 403 y queda en la bitácora", async (t) => {
  const { pedir, denegados, cerrar } = await levantarServidor();
  t.after(cerrar);
  const ruta = "/ventas-de-prueba?desde=2026-11-01&hasta=2026-11-30";

  assert.equal((await pedir(ruta)).estado, 401);
  assert.equal((await pedir(ruta, ROLES.CLIENTE)).estado, 403);
  assert.equal((await pedir("/", ROLES.CLIENTE)).estado, 403);
  assert.equal(denegados.filter(([evento]) => evento === EVENTOS.ACCESO_DENEGADO).length, 2);
});

test("el administrador ve el menú de reportes y cada reporte con su período y totales", async (t) => {
  const { pedir, consultas, cerrar } = await levantarServidor();
  t.after(cerrar);

  const menu = await pedir("/", ROLES.ADMINISTRADOR);
  assert.equal(menu.estado, 200);
  assert.deepEqual(menu.cuerpo.datos, [{ clave: "ventas-de-prueba", titulo: "Ventas de prueba", filtros: ["familia", "top"] }]);

  const reporte = await pedir("/ventas-de-prueba?desde=2026-11-01&hasta=2026-11-30&top=3", ROLES.ADMINISTRADOR);
  assert.equal(reporte.estado, 200);
  assert.deepEqual(reporte.cuerpo.datos, [{ familia: "Legos", monto: 120.5 }]);
  assert.deepEqual(reporte.cuerpo.meta, {
    reporte: "ventas-de-prueba",
    titulo: "Ventas de prueba",
    desde: "2026-11-01",
    hasta: "2026-11-30",
    filtros: { familia: null, top: 3 },
    total: 1,
    totales: { monto: 120.5 },
    moneda: "USD",
    mensaje: null,
  });
  assert.deepEqual(consultas.at(-1), { ...PERIODO, familia: null, top: 3 });
});

test("un período inválido responde 400 con el campo y un reporte que no existe 404", async (t) => {
  const { pedir, cerrar } = await levantarServidor();
  t.after(cerrar);

  const sinHasta = await pedir("/ventas-de-prueba?desde=2026-11-01", ROLES.ADMINISTRADOR);
  assert.equal(sinHasta.estado, 400);
  assert.deepEqual(sinHasta.cuerpo.error.detalles.campos, ["hasta"]);

  const vacio = await pedir("/ventas-de-prueba?desde=2026-11-01&hasta=2026-11-30&familia=Vac%C3%ADa", ROLES.ADMINISTRADOR);
  assert.equal(vacio.estado, 200);
  assert.deepEqual(vacio.cuerpo.datos, []);
  assert.match(vacio.cuerpo.meta.mensaje, /^No hay ventas/);

  assert.equal((await pedir("/no-existe?desde=2026-11-01&hasta=2026-11-30", ROLES.ADMINISTRADOR)).estado, 404);
});
