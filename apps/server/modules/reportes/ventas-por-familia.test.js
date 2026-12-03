import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { PERIODO_CON_VENTAS, centavos, conectarALaBase } from "./prueba-con-base.js";
import { esperarTurnoDePrueba } from "../../prueba-del-sistema.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

function crearServicio(resultado) {
  const consultas = [];
  const repositorio = {
    ventasPorFamilia: async (filtros) => {
      consultas.push(filtros);
      return resultado;
    },
  };
  return { servicio: new ReportesService({ repositorio }), consultas };
}

test("HU-19: el reporte de ventas por familia solo se filtra por familia", async () => {
  const resultado = {
    filas: [{ familia: "Legos", unidadesVendidas: 3, montoVendido: 90, participacion: 100 }],
    totales: { unidadesVendidas: 3, montoVendido: 90, participacion: 100 },
  };
  const { servicio, consultas } = crearServicio(resultado);

  const reporte = await servicio.generar("ventas-por-familia", { ...PERIODO, familia: " Legos " });
  assert.deepEqual(consultas.at(-1), { ...PERIODO, familia: "Legos" });
  assert.deepEqual(reporte.filas, resultado.filas);
  assert.deepEqual(reporte.totales, resultado.totales);

  await assert.rejects(servicio.generar("ventas-por-familia", { ...PERIODO, cliente: "ana@correo.test" }), EntradaInvalida);
  await assert.rejects(servicio.generar("ventas-por-familia", { ...PERIODO, top: "3" }), EntradaInvalida);
});

test("HU-19: sin ventas de esa familia responde el mensaje", async () => {
  const { servicio } = crearServicio({ filas: [], totales: null });
  const reporte = await servicio.generar("ventas-por-familia", { ...PERIODO, familia: "Peluches" });

  assert.deepEqual(reporte.filas, []);
  assert.match(reporte.mensaje, /con los filtros elegidos/);
});

// Contra la base de datos real, con los datos de prueba de volumen. Si no hay base, se salta.

test("HU-19 en la base: montos y unidades son sumas directas y la participación suma 100", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const { rows } = await pool.query(
    `SELECT familia, sum(cantidad) AS unidades, sum(venta) AS monto
       FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
      GROUP BY 1`,
    [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta]
  );
  const esperado = new Map(rows.map((fila) => [fila.familia, fila]));
  const total = rows.reduce((suma, fila) => suma + centavos(fila.monto), 0);

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.ventasPorFamilia(PERIODO_CON_VENTAS);

  assert.equal(filas.length, esperado.size);
  for (const fila of filas) {
    const otra = esperado.get(fila.familia);
    assert.equal(centavos(fila.montoVendido), centavos(otra.monto), `monto de ${fila.familia}`);
    assert.equal(fila.unidadesVendidas, Number(otra.unidades), `unidades de ${fila.familia}`);
    // A lo sumo el redondeo de dos decimales más la diferencia que absorbe la primera
    assert.ok(Math.abs(fila.participacion - (100 * centavos(otra.monto)) / total) < 0.1, `participación de ${fila.familia}`);
  }
  assert.ok(filas.every((fila, i) => i === 0 || filas[i - 1].montoVendido >= fila.montoVendido), "de mayor a menor");
  assert.equal(centavos(totales.participacion), 10000, "la participación suma exactamente 100");
  assert.equal(centavos(totales.montoVendido), total);

});

test("HU-19 en la base: una familia se abre por producto y sus productos suman lo mismo que ella", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const { filas: familias } = await repositorio.ventasPorFamilia(PERIODO_CON_VENTAS);
  // La de más productos, para que el reparto tenga sentido
  const { rows: [{ familia }] } = await pool.query(
    `SELECT familia FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
      GROUP BY 1 ORDER BY count(DISTINCT sku) DESC, 1 LIMIT 1`,
    [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta]
  );
  const deLaFamilia = familias.find((fila) => fila.familia === familia);

  const { rows } = await pool.query(
    `SELECT sku, sum(cantidad) AS unidades, sum(venta) AS monto
       FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
        AND familia = $3
      GROUP BY 1`,
    [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta, familia]
  );
  const esperado = new Map(rows.map((fila) => [fila.sku, fila]));

  const { filas, totales } = await repositorio.ventasPorFamilia({ ...PERIODO_CON_VENTAS, familia });
  assert.ok(filas.length > 1, "más de un producto");
  assert.equal(filas.length, esperado.size);
  for (const fila of filas) {
    const otra = esperado.get(fila.sku);
    assert.ok(fila.producto, `nombre de ${fila.sku}`);
    assert.equal(centavos(fila.montoVendido), centavos(otra.monto), `monto de ${fila.sku}`);
    assert.equal(fila.unidadesVendidas, Number(otra.unidades), `unidades de ${fila.sku}`);
  }
  assert.ok(filas.every((fila, i) => i === 0 || filas[i - 1].montoVendido >= fila.montoVendido), "de mayor a menor");
  assert.equal(filas.reduce((suma, fila) => suma + centavos(fila.montoVendido), 0), centavos(deLaFamilia.montoVendido));

  // Los totales son los de la familia: dentro de ella suman 100 y en el período, lo de su fila
  assert.deepEqual(totales, {
    unidadesVendidas: deLaFamilia.unidadesVendidas,
    montoVendido: deLaFamilia.montoVendido,
    participacionEnLaFamilia: 100,
    participacionDeLaFamiliaEnElPeriodo: deLaFamilia.participacion,
  });
});

test("HU-19 en la base: un producto que cambia de familia después de venderse sigue contando en la que tenía", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  // Todo dentro de una transacción que se deshace al final
  const cliente = await pool.connect();
  await cliente.query("BEGIN");
  await esperarTurnoDePrueba(cliente);
  try {
    const repositorio = new ReportesRepository({ pool: cliente });
    const antes = await repositorio.ventasPorFamilia(PERIODO_CON_VENTAS);

    // El producto que más se vendió pasa a la familia con menos ventas, y esa familia se renombra
    const { rows: [vendido] } = await cliente.query(
      `SELECT v.sku, p.categoria FROM reportes.v_lineas_venta v JOIN catalogo.producto p USING (sku)
        WHERE p.estado = 'activo' GROUP BY v.sku, p.categoria ORDER BY sum(v.venta) DESC LIMIT 1`
    );
    const destino = antes.filas.at(-1).familia;
    // Con el catálogo del cliente (db:cliente) los productos vendidos quedan descontinuados
    if (!vendido || destino === vendido.categoria) {
      t.skip("Hace falta un producto activo con ventas y otra familia (npm --prefix database run db:reset)");
      return;
    }
    await cliente.query(`UPDATE catalogo.producto SET categoria = $2 WHERE sku = $1`, [vendido.sku, destino]);
    await cliente.query(`UPDATE catalogo.familia SET nombre = nombre || ' (nueva)' WHERE nombre = $1`, [destino]);

    const despues = await repositorio.ventasPorFamilia(PERIODO_CON_VENTAS);
    assert.deepEqual(despues, antes);
  } finally {
    await cliente.query("ROLLBACK");
    cliente.release();
  }
});
