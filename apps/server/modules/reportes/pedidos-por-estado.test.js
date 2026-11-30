import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { configuracion } from "../../configuracion.js";
import { crearPool } from "../../shared/db/pool.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

const FILAS = [
  { estado: "colocado", cantidadDePedidos: 1, pedidosPagados: 0, montoTotal: 20, horasPromedioDesdeElEstadoAnterior: null },
  { estado: "procesado", cantidadDePedidos: 2, pedidosPagados: 2, montoTotal: 50.5, horasPromedioDesdeElEstadoAnterior: 4.5 },
];

function crearServicio(resultado = { filas: FILAS, totales: { cantidadDePedidos: 3, pedidosPagados: 2, montoTotal: 70.5 } }) {
  const consultas = [];
  const repositorio = {
    pedidosPorEstado: async (filtros) => {
      consultas.push(filtros);
      return resultado;
    },
  };
  return { servicio: new ReportesService({ repositorio }), consultas };
}

test("el reporte de pedidos por estado sale en el menu sin filtros aparte del periodo", () => {
  const { servicio } = crearServicio();

  assert.deepEqual(
    servicio.listar().find(({ clave }) => clave === "pedidos-por-estado"),
    { clave: "pedidos-por-estado", titulo: "Pedidos por estado", filtros: [] }
  );
});

test("devuelve las filas y los totales de la base con el periodo que se pidio", async () => {
  const { servicio, consultas } = crearServicio();

  const reporte = await servicio.generar("pedidos-por-estado", PERIODO);

  assert.deepEqual(consultas, [PERIODO]);
  assert.equal(reporte.titulo, "Pedidos por estado");
  assert.equal(reporte.mensaje, null);
  assert.deepEqual(reporte.filas, FILAS);
  assert.deepEqual(reporte.totales, { cantidadDePedidos: 3, pedidosPagados: 2, montoTotal: 70.5 });
});

test("sin pedidos en el periodo el mensaje habla de pedidos y no de ventas", async () => {
  const { servicio } = crearServicio({ filas: [], totales: null });

  assert.equal(
    (await servicio.generar("pedidos-por-estado", PERIODO)).mensaje,
    "No hay pedidos hechos entre el 01/11/2026 y el 30/11/2026."
  );
  assert.equal(
    (await servicio.generar("pedidos-por-estado", { desde: "2026-11-03", hasta: "2026-11-03" })).mensaje,
    "No hay pedidos hechos el 03/11/2026."
  );
});

test("el periodo es obligatorio y no acepta filtros de otros reportes", async () => {
  const { servicio } = crearServicio();

  await assert.rejects(servicio.generar("pedidos-por-estado", {}), EntradaInvalida);
  await assert.rejects(servicio.generar("pedidos-por-estado", { ...PERIODO, top: "5" }), EntradaInvalida);
});

const horasEntre = (desde, hasta) => (new Date(hasta) - new Date(desde)) / 3600000;

test("en la base: los conteos, el monto y los tiempos coinciden con el historial de cada pedido", async (t) => {
  const pool = crearPool(configuracion.baseDeDatos);
  t.after(() => pool.end());
  try {
    await pool.query("SELECT 1");
  } catch {
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
    return;
  }

  const periodo = { desde: "2026-09-01", hasta: "2026-11-30" };
  // Los pedidos del periodo con otra forma de tomar los dias en la hora de la tienda
  const { rows: pedidos } = await pool.query(
    `SELECT correo_cliente, num_carrito, estado, subtotal + impuesto + costo_entrega AS total
       FROM reportes.v_pedidos_por_cliente
      WHERE (fecha_pedido_realizado AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date`,
    [periodo.desde, periodo.hasta]
  );
  if (pedidos.length === 0) {
    t.skip("La base no tiene pedidos de septiembre a noviembre de 2026 (npm --prefix database run db:reset)");
    return;
  }

  const { filas, totales } = await new ReportesRepository({ pool }).pedidosPorEstado(periodo);
  const fila = (estado) => filas.find((f) => f.estado === estado);

  assert.deepEqual(filas.map((f) => f.estado), ["colocado", "procesado", "en_transito", "finalizado", "en_disputa", "cancelado"]);
  assert.equal(totales.cantidadDePedidos, pedidos.length);
  for (const { estado } of filas) {
    const deEseEstado = pedidos.filter((p) => p.estado === estado);
    assert.equal(fila(estado).cantidadDePedidos, deEseEstado.length, estado);
    const monto = deEseEstado.reduce((suma, p) => suma + Number(p.total), 0);
    assert.ok(Math.abs(fila(estado).montoTotal - monto) < 0.01, estado);
  }

  // El tiempo se recalcula a mano: la primera vez que cada pedido llego a cada estado
  const { rows: historial } = await pool.query(
    `SELECT correo_cliente, num_carrito, estado, min(fecha) AS fecha
       FROM pedidos.historial_estado
      GROUP BY 1, 2, 3`
  );
  const llegadas = new Map();
  for (const h of historial) llegadas.set(`${h.correo_cliente}|${h.num_carrito}|${h.estado}`, h.fecha);
  const pasos = [["colocado", "procesado"], ["procesado", "en_transito"], ["en_transito", "finalizado"]];
  for (const [anterior, estado] of pasos) {
    const horas = pedidos
      .map((p) => [llegadas.get(`${p.correo_cliente}|${p.num_carrito}|${anterior}`), llegadas.get(`${p.correo_cliente}|${p.num_carrito}|${estado}`)])
      .filter(([desde, hasta]) => desde && hasta && hasta >= desde)
      .map(([desde, hasta]) => horasEntre(desde, hasta));
    const esperado = horas.length === 0 ? null : Math.round((horas.reduce((a, b) => a + b, 0) / horas.length) * 10) / 10;
    assert.equal(fila(estado).horasPromedioDesdeElEstadoAnterior, esperado, `${anterior} -> ${estado}`);
  }
  for (const estado of ["colocado", "en_disputa", "cancelado"]) {
    assert.equal(fila(estado).horasPromedioDesdeElEstadoAnterior, null, estado);
  }
});
