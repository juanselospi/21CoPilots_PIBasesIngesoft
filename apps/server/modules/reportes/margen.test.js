import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { PERIODO_CON_VENTAS, centavos, conectarALaBase } from "./prueba-con-base.js";
import { esperarTurnoDePrueba } from "../../prueba-del-sistema.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

test("HU-20: el reporte de margen se filtra por familia y por producto", async () => {
  const consultas = [];
  const servicio = new ReportesService({
    repositorio: {
      margen: async (filtros) => {
        consultas.push(filtros);
        return { filas: [], totales: null };
      },
    },
  });

  await servicio.generar("margen-por-familia", PERIODO);
  assert.deepEqual(consultas.at(-1), { ...PERIODO, familia: null, producto: null });

  await servicio.generar("margen-por-familia", { ...PERIODO, familia: " Legos ", producto: "leg-001" });
  assert.deepEqual(consultas.at(-1), { ...PERIODO, familia: "Legos", producto: "LEG-001" });

  await assert.rejects(servicio.generar("margen-por-familia", { ...PERIODO, cliente: "ana@correo.test" }), EntradaInvalida);
});

// Contra la base de datos real, con los datos de prueba de volumen. Si no hay base, se salta.

test("HU-20 en la base: venta, costo y utilidad son sumas de las líneas y el margen se calcula sobre el costo", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const { rows } = await pool.query(
    `SELECT familia, sum(venta) AS venta, sum(costo) AS costo, sum(costo * margen_familia) AS ponderado
       FROM reportes.v_lineas_venta
      WHERE (fecha AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
      GROUP BY 1`,
    [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta]
  );
  const esperado = new Map(rows.map((fila) => [fila.familia, fila]));

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.margen(PERIODO_CON_VENTAS);

  assert.equal(filas.length, esperado.size);
  for (const fila of filas) {
    const otra = esperado.get(fila.familia);
    assert.equal(centavos(fila.venta), centavos(otra.venta), `venta de ${fila.familia}`);
    assert.equal(centavos(fila.costo), centavos(otra.costo), `costo de ${fila.familia}`);
    assert.equal(centavos(fila.utilidad), centavos(fila.venta) - centavos(fila.costo), `utilidad de ${fila.familia}`);
    const obtenido = (100 * (Number(otra.venta) - Number(otra.costo))) / Number(otra.costo);
    assert.ok(Math.abs(fila.margenObtenido - obtenido) < 0.01, `margen obtenido de ${fila.familia}`);
    assert.ok(Math.abs(fila.margenConfigurado - Number(otra.ponderado) / Number(otra.costo)) < 0.01);
    assert.equal(centavos(fila.diferencia), centavos(fila.margenObtenido) - centavos(fila.margenConfigurado));
  }
  const suma = (campo) => filas.reduce((total, fila) => total + centavos(fila[campo]), 0);
  assert.equal(centavos(totales.venta), suma("venta"));
  assert.equal(centavos(totales.costo), suma("costo"));
  assert.equal(centavos(totales.utilidad), suma("utilidad"));
});

test("HU-20 en la base: al abrir una familia sale una fila por producto con los mismos totales", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const { filas: familias } = await repositorio.margen(PERIODO_CON_VENTAS);
  const [familia] = familias;

  const abierta = await repositorio.margen({ ...PERIODO_CON_VENTAS, familia: familia.familia });
  assert.ok(abierta.filas.length > 0);
  assert.ok(abierta.filas.every((fila) => fila.sku && fila.producto && !("familia" in fila)));
  assert.equal(centavos(abierta.totales.venta), centavos(familia.venta));
  assert.equal(abierta.totales.margenObtenido, familia.margenObtenido);
  assert.equal(abierta.totales.margenConfigurado, familia.margenConfigurado);

  const [producto] = abierta.filas;
  const solo = await repositorio.margen({ ...PERIODO_CON_VENTAS, producto: producto.sku });
  assert.deepEqual(solo.filas, [producto]);
});

test("HU-20 en la base: cambiar hoy el margen o el costo no cambia un período pasado", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const cliente = await pool.connect();
  await cliente.query("BEGIN");
  await esperarTurnoDePrueba(cliente);
  try {
    const repositorio = new ReportesRepository({ pool: cliente });
    const antes = await repositorio.margen(PERIODO_CON_VENTAS);

    await cliente.query(`UPDATE catalogo.familia SET margen_ganancia = margen_ganancia + 15, importacion = importacion + 5`);
    await cliente.query(`UPDATE catalogo.producto SET item = item * 2`);

    assert.deepEqual(await repositorio.margen(PERIODO_CON_VENTAS), antes);
  } finally {
    await cliente.query("ROLLBACK");
    cliente.release();
  }
});

test("HU-20 en la base: el margen configurado es el que tenía la familia en cada período", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  // Los datos de volumen suben «Funko Pop» de 40 % a 45 % el 15/10. Los pedidos de
  // 04_pedidos.sql del 28/10 y el 01/11 se cargan antes y conservan el 40 %, por eso
  // noviembre empieza el 02
  const repositorio = new ReportesRepository({ pool });
  const funko = async (desde, hasta) =>
    (await repositorio.margen({ desde, hasta })).filas.find((fila) => fila.familia === "Funko Pop");

  const septiembre = await funko("2026-09-01", "2026-09-30");
  const noviembre = await funko("2026-11-02", "2026-11-30");
  if (!septiembre || !noviembre) {
    t.skip("Los datos de prueba no traen ventas de Funko Pop en septiembre y noviembre");
    return;
  }
  assert.equal(septiembre.margenConfigurado, 40);
  assert.equal(noviembre.margenConfigurado, 45);
  // En todo el trimestre queda entre los dos, ponderado por el costo vendido
  const trimestre = await funko(PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta);
  assert.ok(trimestre.margenConfigurado > 40 && trimestre.margenConfigurado < 45);
});
