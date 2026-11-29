import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { acomodarMatriz } from "./catalogo-de-reportes.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { configuracion } from "../../configuracion.js";
import { crearPool } from "../../shared/db/pool.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

// Lo que devuelve la consulta con GROUPING SETS: celdas, totales por cliente,
// por familia y el general (correoCliente o familia en null)
const GRUPOS = [
  { correoCliente: "ana@correo.test", nombreCliente: "Ana", familia: "Legos", monto: 50 },
  { correoCliente: "ana@correo.test", nombreCliente: "Ana", familia: null, monto: 50 },
  { correoCliente: "beto@correo.test", nombreCliente: "Beto", familia: "Funko Pop", monto: 30 },
  { correoCliente: "beto@correo.test", nombreCliente: "Beto", familia: "Legos", monto: 45.5 },
  { correoCliente: "beto@correo.test", nombreCliente: "Beto", familia: null, monto: 75.5 },
  { correoCliente: null, nombreCliente: null, familia: "Legos", monto: 95.5 },
  { correoCliente: null, nombreCliente: null, familia: "Funko Pop", monto: 30 },
  { correoCliente: null, nombreCliente: null, familia: null, monto: 125.5 },
];

function crearServicio(grupos = GRUPOS) {
  const consultas = [];
  const repositorio = {
    matrizClientePorFamilia: async (filtros) => {
      consultas.push(filtros);
      return grupos;
    },
  };
  return { servicio: new ReportesService({ repositorio }), consultas };
}

test("HU-22: una fila por cliente, una columna por familia y los totales que calculó la base", async () => {
  const { servicio } = crearServicio();
  const reporte = await servicio.generar("matriz-cliente-familia", PERIODO);

  assert.equal(reporte.titulo, "Matriz cliente × familia");
  assert.equal(reporte.mensaje, null);
  // Clientes de mayor a menor total; una celda sin compras vale 0
  assert.deepEqual(reporte.filas, [
    { correoCliente: "beto@correo.test", nombreCliente: "Beto", porFamilia: { "Funko Pop": 30, Legos: 45.5 }, total: 75.5 },
    { correoCliente: "ana@correo.test", nombreCliente: "Ana", porFamilia: { "Funko Pop": 0, Legos: 50 }, total: 50 },
  ]);
  // Familias en orden alfabético, con su total y el general
  assert.deepEqual(reporte.totales, {
    familias: ["Funko Pop", "Legos"],
    porFamilia: { "Funko Pop": 30, Legos: 95.5 },
    total: 125.5,
  });
  assert.deepEqual(Object.keys(reporte.filas[0].porFamilia), reporte.totales.familias);
});

test("HU-22: los filtros de cliente y familia llegan normalizados a la consulta", async () => {
  const { servicio, consultas } = crearServicio();
  await servicio.generar("matriz-cliente-familia", { ...PERIODO, cliente: " Ana@Correo.test ", familia: " Legos " });

  assert.deepEqual(consultas.at(-1), { ...PERIODO, cliente: "ana@correo.test", familia: "Legos" });
});

test("HU-22: el período es obligatorio y el Top no es un filtro de este reporte", async () => {
  const { servicio } = crearServicio();

  await assert.rejects(servicio.generar("matriz-cliente-familia", { desde: "2026-11-01" }), EntradaInvalida);
  await assert.rejects(servicio.generar("matriz-cliente-familia", { ...PERIODO, top: "5" }), EntradaInvalida);
});

test("HU-22: sin ventas en el período responde la tabla vacía con un mensaje", async () => {
  // Sin ventas el repositorio ya descartó el total general vacío
  const { servicio } = crearServicio([]);
  const reporte = await servicio.generar("matriz-cliente-familia", PERIODO);

  assert.deepEqual(reporte.filas, []);
  assert.equal(reporte.totales, null);
  assert.equal(reporte.mensaje, "No hay ventas entre el 01/11/2026 y el 30/11/2026.");
});

// -----------------------------------------------------------------------
// Contra la base de datos real, con los datos de prueba de volumen
// (database/semillas/demo/05_volumen.sql). Si no hay base, se salta.
// -----------------------------------------------------------------------

const centavos = (monto) => Math.round(Number(monto) * 100);

test("HU-22 en la base: las celdas y los totales de la matriz son sumas directas sobre v_lineas_venta", async (t) => {
  const pool = crearPool(configuracion.baseDeDatos);
  t.after(() => pool.end());
  try {
    await pool.query("SELECT 1");
  } catch {
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
    return;
  }

  const periodo = { desde: "2026-09-01", hasta: "2026-11-30" };
  // Sumas directas, con otra forma de tomar los días en la hora de la tienda
  const directo = async (agrupar) => {
    const { rows } = await pool.query(
      `SELECT ${agrupar} AS llave, sum(venta) AS monto
         FROM reportes.v_lineas_venta
        WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
        GROUP BY 1`,
      [periodo.desde, periodo.hasta]
    );
    return new Map(rows.map((fila) => [fila.llave, centavos(fila.monto)]));
  };
  const porCliente = await directo("correo_cliente");
  if (porCliente.size === 0) {
    t.skip("La base no tiene ventas de septiembre a noviembre de 2026 (npm --prefix database run db:reset)");
    return;
  }
  const porFamilia = await directo("familia");
  const porCelda = await directo("correo_cliente || ' | ' || familia");
  const general = [...porCliente.values()].reduce((suma, monto) => suma + monto, 0);

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = acomodarMatriz(await repositorio.matrizClientePorFamilia(periodo));

  assert.equal(filas.length, porCliente.size, "una fila por cliente con compras");
  assert.deepEqual(totales.familias, [...porFamilia.keys()].sort((a, b) => a.localeCompare(b, "es")));
  for (const fila of filas) {
    assert.equal(centavos(fila.total), porCliente.get(fila.correoCliente), `total de ${fila.correoCliente}`);
    // La fila suma su total
    const sumaDeLaFila = Object.values(fila.porFamilia).reduce((suma, monto) => suma + centavos(monto), 0);
    assert.equal(sumaDeLaFila, centavos(fila.total), `fila de ${fila.correoCliente}`);
    for (const [familia, monto] of Object.entries(fila.porFamilia)) {
      assert.equal(centavos(monto), porCelda.get(`${fila.correoCliente} | ${familia}`) ?? 0, `${fila.correoCliente} en ${familia}`);
    }
  }
  for (const familia of totales.familias) {
    assert.equal(centavos(totales.porFamilia[familia]), porFamilia.get(familia), `total de ${familia}`);
    // La columna suma su total
    const sumaDeLaColumna = filas.reduce((suma, fila) => suma + centavos(fila.porFamilia[familia]), 0);
    assert.equal(sumaDeLaColumna, centavos(totales.porFamilia[familia]), `columna de ${familia}`);
  }
  assert.equal(centavos(totales.total), general, "total general");
  // De mayor a menor
  assert.ok(filas.every((fila, i) => i === 0 || filas[i - 1].total >= fila.total));

  // Con el filtro de cliente queda solo su fila, con el mismo total
  const unCliente = filas[0].correoCliente;
  const filtrado = acomodarMatriz(await repositorio.matrizClientePorFamilia({ ...periodo, cliente: unCliente }));
  assert.deepEqual(filtrado.filas.map((fila) => fila.correoCliente), [unCliente]);
  assert.equal(centavos(filtrado.totales.total), porCliente.get(unCliente));
});
