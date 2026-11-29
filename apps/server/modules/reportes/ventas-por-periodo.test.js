import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { PERIODO_CON_VENTAS, centavos, conectarALaBase } from "./prueba-con-base.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

test("HU-21: el reporte por período se agrupa por día si no se elige y acepta familia y canal", async () => {
  const consultas = [];
  const servicio = new ReportesService({
    repositorio: {
      ventasPorPeriodo: async (filtros) => {
        consultas.push(filtros);
        return { filas: [], totales: null };
      },
    },
  });

  await servicio.generar("ventas-por-periodo", PERIODO);
  assert.deepEqual(consultas.at(-1), { ...PERIODO, agrupacion: "dia", familia: null, canal: null });

  await servicio.generar("ventas-por-periodo", { ...PERIODO, agrupacion: "Semana", familia: "Legos", canal: "WHATSAPP" });
  assert.deepEqual(consultas.at(-1), { ...PERIODO, agrupacion: "semana", familia: "Legos", canal: "whatsapp" });

  await assert.rejects(servicio.generar("ventas-por-periodo", { ...PERIODO, canal: "correo" }), EntradaInvalida);
  await assert.rejects(servicio.generar("ventas-por-periodo", { ...PERIODO, agrupacion: "año" }), EntradaInvalida);
});

// Contra la base de datos real, con los datos de prueba de volumen. Si no hay base, se salta.

test("HU-21 en la base: un mes por fila, con la variación calculada a mano y el total igual al de los otros reportes", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.ventasPorPeriodo({ ...PERIODO_CON_VENTAS, agrupacion: "mes" });

  assert.deepEqual(filas.map((fila) => fila.periodo), ["2026-09-01", "2026-10-01", "2026-11-01"]);
  // El primero no tiene período anterior
  assert.equal(filas[0].variacion, null);
  for (const [anterior, actual] of [filas.slice(0, 2), filas.slice(1, 3)]) {
    const aMano = Math.round(((actual.montoVendido - anterior.montoVendido) / anterior.montoVendido) * 10000) / 100;
    assert.ok(Math.abs(actual.variacion - aMano) <= 0.01, `variación de ${actual.periodo}`);
  }

  const porCliente = await repositorio.ventasPorCliente(PERIODO_CON_VENTAS);
  const porFamilia = await repositorio.ventasPorFamilia(PERIODO_CON_VENTAS);
  assert.equal(centavos(totales.montoVendido), centavos(porCliente.totales.montoTotal), "igual al reporte 1");
  assert.equal(centavos(totales.montoVendido), centavos(porFamilia.totales.montoVendido), "igual al reporte 2");
  assert.equal(totales.cantidadDePedidos, porCliente.totales.cantidadDePedidos);
});

test("HU-21 en la base: los días sin ventas salen en 0 y el siguiente no divide entre cero", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const { filas } = await repositorio.ventasPorPeriodo({ ...PERIODO_CON_VENTAS, agrupacion: "dia" });

  // Un día por fila, sin saltos, del primero al último del período
  assert.equal(filas.length, 91);
  assert.equal(filas[0].periodo, PERIODO_CON_VENTAS.desde);
  assert.equal(filas.at(-1).periodo, PERIODO_CON_VENTAS.hasta);

  for (let i = 1; i < filas.length; i++) {
    const anterior = filas[i - 1];
    const variacion = filas[i].variacion;
    if (anterior.montoVendido === 0) assert.equal(variacion, null, `después del ${anterior.periodo}, sin ventas`);
    else assert.ok(Number.isFinite(variacion), `variación del ${filas[i].periodo}`);
  }
  const sinVentas = filas.filter((fila) => fila.montoVendido === 0);
  assert.ok(sinVentas.every((fila) => fila.cantidadDePedidos === 0));
});

test("HU-21 en la base: las semanas van de lunes a domingo y los filtros reducen el total", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const semanas = await repositorio.ventasPorPeriodo({ ...PERIODO_CON_VENTAS, agrupacion: "semana" });
  // El 01/09/2026 es martes: la primera semana es la del lunes 31/08
  assert.equal(semanas.filas[0].periodo, "2026-08-31");
  assert.ok(semanas.filas.every((fila) => new Date(`${fila.periodo}T00:00:00Z`).getUTCDay() === 1));

  const { rows } = await pool.query(
    `SELECT canal, sum(venta) AS monto FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
      GROUP BY 1`,
    [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta]
  );
  for (const { canal, monto } of rows) {
    const delCanal = await repositorio.ventasPorPeriodo({ ...PERIODO_CON_VENTAS, agrupacion: "mes", canal });
    assert.equal(centavos(delCanal.totales.montoVendido), centavos(monto), `total del canal ${canal}`);
  }

  const vacio = await repositorio.ventasPorPeriodo({ desde: "2001-01-01", hasta: "2001-01-31", agrupacion: "dia" });
  assert.deepEqual(vacio, { filas: [], totales: null });
});
