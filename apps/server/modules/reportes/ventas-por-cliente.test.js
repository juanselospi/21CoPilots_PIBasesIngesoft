import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { acomodarMatriz } from "./catalogo-de-reportes.js";
import { aRespuestaDeReporte } from "./reportes.dto.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { configuracion } from "../../configuracion.js";
import { crearPool } from "../../shared/db/pool.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

const RESULTADO = Object.freeze({
  filas: [
    {
      nombreCliente: "Beto",
      correoCliente: "beto@correo.test",
      cantidadDePedidos: 2,
      montoTotal: 75.5,
      ticketPromedio: 37.75,
      ultimaCompra: "2026-11-20T15:00:00.000Z",
    },
  ],
  totales: { cantidadDePedidos: 3, montoTotal: 125.5, ticketPromedio: 41.83, clientes: 2 },
});

function crearServicio(resultado = RESULTADO) {
  const consultas = [];
  const repositorio = {
    ventasPorCliente: async (filtros) => {
      consultas.push(filtros);
      return resultado;
    },
  };
  return { servicio: new ReportesService({ repositorio }), consultas };
}

test("HU-18: el reporte de ventas por cliente responde las filas y los totales del período", async () => {
  const { servicio } = crearServicio();
  const respuesta = aRespuestaDeReporte(await servicio.generar("ventas-por-cliente", PERIODO));

  assert.deepEqual(respuesta.datos, RESULTADO.filas);
  assert.equal(respuesta.meta.titulo, "Ventas por cliente");
  assert.deepEqual(respuesta.meta.totales, RESULTADO.totales);
  assert.equal(respuesta.meta.mensaje, null);
  assert.equal(respuesta.meta.moneda, "USD");
});

test("HU-18: el cliente y el Top llegan normalizados; familia y agrupación no son filtros de este reporte", async () => {
  const { servicio, consultas } = crearServicio();

  await servicio.generar("ventas-por-cliente", { ...PERIODO, cliente: " Beto@Correo.test ", top: "5" });
  assert.deepEqual(consultas.at(-1), { ...PERIODO, cliente: "beto@correo.test", top: 5 });

  await servicio.generar("ventas-por-cliente", PERIODO);
  assert.deepEqual(consultas.at(-1), { ...PERIODO, cliente: null, top: null });

  await assert.rejects(servicio.generar("ventas-por-cliente", { ...PERIODO, familia: "Legos" }), EntradaInvalida);
  await assert.rejects(servicio.generar("ventas-por-cliente", { ...PERIODO, top: "0" }), EntradaInvalida);
});

test("HU-18: sin ventas responde la tabla vacía con el mensaje", async () => {
  const { servicio } = crearServicio({ filas: [], totales: null });
  const reporte = await servicio.generar("ventas-por-cliente", { ...PERIODO, cliente: "nadie@correo.test" });

  assert.deepEqual(reporte.filas, []);
  assert.equal(reporte.mensaje, "No hay ventas entre el 01/11/2026 y el 30/11/2026 con los filtros elegidos.");
});

// -----------------------------------------------------------------------
// Contra la base de datos real, con los datos de prueba de volumen
// (database/semillas/demo/05_volumen.sql). Si no hay base, se salta.
// -----------------------------------------------------------------------

const centavos = (monto) => Math.round(Number(monto) * 100);

async function conectar(t) {
  const pool = crearPool(configuracion.baseDeDatos);
  t.after(() => pool.end());
  try {
    await pool.query("SELECT 1");
    return pool;
  } catch {
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
    return null;
  }
}

test("HU-18 en la base: cada cliente y el total son sumas directas sobre v_lineas_venta", async (t) => {
  const pool = await conectar(t);
  if (!pool) return;

  const periodo = { desde: "2026-09-01", hasta: "2026-11-30" };
  // Las mismas cuentas, tomando los días en la hora de la tienda de otra forma
  const { rows: directo } = await pool.query(
    `SELECT correo_cliente, count(DISTINCT num_carrito) AS pedidos, sum(venta) AS monto, max(fecha) AS ultima
       FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
      GROUP BY 1`,
    [periodo.desde, periodo.hasta]
  );
  if (directo.length === 0) {
    t.skip("La base no tiene ventas de septiembre a noviembre de 2026 (npm --prefix database run db:reset)");
    return;
  }
  const esperado = new Map(directo.map((fila) => [fila.correo_cliente, fila]));

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.ventasPorCliente(periodo);

  assert.equal(filas.length, esperado.size, "una fila por cliente con compras");
  assert.equal(totales.clientes, esperado.size);
  for (const fila of filas) {
    const otro = esperado.get(fila.correoCliente);
    assert.equal(centavos(fila.montoTotal), centavos(otro.monto), `monto de ${fila.correoCliente}`);
    assert.equal(fila.cantidadDePedidos, Number(otro.pedidos), `pedidos de ${fila.correoCliente}`);
    assert.equal(fila.ticketPromedio, Math.round((Number(otro.monto) / Number(otro.pedidos)) * 100) / 100);
    assert.equal(fila.ultimaCompra.getTime(), otro.ultima.getTime(), `última compra de ${fila.correoCliente}`);
  }
  // De mayor a menor monto
  assert.ok(filas.every((fila, i) => i === 0 || filas[i - 1].montoTotal >= fila.montoTotal));

  // La suma de los clientes es el total, y es el mismo del reporte 5 en el mismo período
  const suma = filas.reduce((total, fila) => total + centavos(fila.montoTotal), 0);
  assert.equal(centavos(totales.montoTotal), suma);
  assert.equal(totales.cantidadDePedidos, filas.reduce((total, fila) => total + fila.cantidadDePedidos, 0));
  const matriz = acomodarMatriz(await repositorio.matrizClientePorFamilia(periodo));
  assert.equal(centavos(totales.montoTotal), centavos(matriz.totales.total), "igual al total de la matriz cliente × familia");
});

test("HU-18 en la base: el Top recorta las filas pero no los totales, y el filtro de cliente deja solo el suyo", async (t) => {
  const pool = await conectar(t);
  if (!pool) return;

  const periodo = { desde: "2026-09-01", hasta: "2026-11-30" };
  const repositorio = new ReportesRepository({ pool });
  const todos = await repositorio.ventasPorCliente(periodo);
  if (todos.filas.length < 4) {
    t.skip("Hacen falta los datos de prueba de volumen (npm --prefix database run db:reset)");
    return;
  }

  const top = await repositorio.ventasPorCliente({ ...periodo, top: 3 });
  assert.deepEqual(top.filas, todos.filas.slice(0, 3));
  assert.deepEqual(top.totales, todos.totales);

  const [primero] = todos.filas;
  const uno = await repositorio.ventasPorCliente({ ...periodo, cliente: primero.correoCliente });
  assert.deepEqual(uno.filas, [primero]);
  assert.equal(uno.totales.montoTotal, primero.montoTotal);

  const vacio = await repositorio.ventasPorCliente({ desde: "2001-01-01", hasta: "2001-01-31" });
  assert.deepEqual(vacio, { filas: [], totales: null });
});
