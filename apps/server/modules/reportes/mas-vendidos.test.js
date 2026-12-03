import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { PERIODO_CON_VENTAS, centavos, conectarALaBase } from "./prueba-con-base.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

test("HU-26: los más vendidos aceptan familia y Top, y los sin ventas tienen su propio mensaje", async () => {
  const consultas = [];
  const servicio = new ReportesService({
    repositorio: {
      masVendidos: async (filtros) => {
        consultas.push(filtros);
        return { filas: [], totales: null };
      },
      sinVentas: async () => ({ filas: [], totales: null }),
    },
  });

  await servicio.generar("productos-mas-vendidos", { ...PERIODO, familia: "Legos", top: "5" });
  assert.deepEqual(consultas.at(-1), { ...PERIODO, familia: "Legos", top: 5 });

  const vacio = await servicio.generar("productos-sin-ventas", PERIODO);
  assert.equal(vacio.mensaje, "Todos los productos activos se vendieron al menos una vez entre el 01/11/2026 y el 30/11/2026.");
});

// Contra la base de datos real, con los datos de prueba de volumen. Si no hay base, se salta.

test("HU-26 en la base: el Top 10 por unidades y por monto coincide con una consulta directa", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const directo = async (orden) => {
    const { rows } = await pool.query(
      `SELECT sku FROM reportes.v_lineas_venta
        WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
        GROUP BY sku ORDER BY ${orden}, sku LIMIT 10`,
      [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta]
    );
    return rows.map(({ sku }) => sku);
  };
  const porUnidades = await directo("sum(cantidad) DESC, sum(venta) DESC");
  const porMonto = await directo("sum(venta) DESC, sum(cantidad) DESC");

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.masVendidos(PERIODO_CON_VENTAS);

  const primeros = (campo) =>
    filas.filter((fila) => fila[campo] <= 10).sort((a, b) => a[campo] - b[campo]).map(({ sku }) => sku);
  assert.deepEqual(primeros("lugarPorUnidades"), porUnidades);
  assert.deepEqual(primeros("lugarPorMonto"), porMonto);
  // Solo salen los que están en alguna de las dos listas, ordenados por unidades
  assert.equal(filas.length, new Set([...porUnidades, ...porMonto]).size);
  assert.ok(filas.every((fila, i) => i === 0 || filas[i - 1].lugarPorUnidades < fila.lugarPorUnidades));
  assert.equal(centavos(totales.montoVendido), filas.reduce((suma, fila) => suma + centavos(fila.montoVendido), 0));

  const top3 = await repositorio.masVendidos({ ...PERIODO_CON_VENTAS, top: 3 });
  assert.ok(top3.filas.every((fila) => fila.lugarPorUnidades <= 3 || fila.lugarPorMonto <= 3));
});

test("HU-26 en la base: la lista sin ventas cambia con el período y no trae productos vendidos en él", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const hasta = PERIODO_CON_VENTAS.hasta;
  const corta = await repositorio.sinVentas({ desde: "2026-11-28", hasta });
  const larga = await repositorio.sinVentas({ desde: "2026-11-01", hasta });

  // Con menos días hay al menos los mismos productos sin venderse, y los de la ventana larga también están en la corta
  assert.ok(corta.filas.length >= larga.filas.length);
  const enLaCorta = new Set(corta.filas.map(({ sku }) => sku));
  assert.ok(larga.filas.every(({ sku }) => enLaCorta.has(sku)));

  const { rows } = await pool.query(
    `SELECT DISTINCT sku FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN '2026-11-28' AND $1::date`,
    [hasta]
  );
  const vendidos = new Set(rows.map(({ sku }) => sku));
  assert.ok(corta.filas.every(({ sku }) => !vendidos.has(sku)), "ninguno se vendió en el período");

  // Los que nunca se vendieron van primero y sin días; los demás, de más a menos días
  if (corta.filas.length === 0) return;
  const conVenta = corta.filas.filter((fila) => fila.ultimaVenta !== null);
  assert.ok(corta.filas.slice(0, corta.filas.length - conVenta.length).every((fila) => fila.diasSinVender === null));
  assert.ok(conVenta.every((fila, i) => i === 0 || conVenta[i - 1].diasSinVender >= fila.diasSinVender));
  assert.equal(corta.totales.productos, corta.filas.length);
});
