import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { PERIODO_CON_VENTAS, centavos, conectarALaBase } from "./prueba-con-base.js";

const PERIODO = { desde: "2026-10-01", hasta: "2026-10-31" };

function crearServicio(resultados) {
  const consultas = [];
  const responder = (metodo) => async (filtros) => {
    consultas.push([metodo, filtros]);
    return resultados[metodo];
  };
  const repositorio = {
    inventarioValorizado: responder("inventarioValorizado"),
    productosBajoMinimo: responder("productosBajoMinimo"),
  };
  return { servicio: new ReportesService({ repositorio }), consultas };
}

test("HU-23: el inventario valorizado sin filtros responde una fila por familia con sus totales", async () => {
  const resultado = {
    filas: [{ familia: "Legos", productos: 2, existencias: 10, valor: 600, unidadesVendidas: 4, bajoMinimo: 1 }],
    totales: { productos: 2, existencias: 10, valor: 600, unidadesVendidas: 4, bajoMinimo: 1 },
  };
  const { servicio, consultas } = crearServicio({ inventarioValorizado: resultado });

  const reporte = await servicio.generar("inventario-valorizado", PERIODO);
  assert.equal(reporte.titulo, "Inventario valorizado");
  assert.deepEqual(consultas.at(-1), ["inventarioValorizado", { ...PERIODO, familia: null, producto: null }]);
  assert.deepEqual(reporte.filas, resultado.filas);
  assert.deepEqual(reporte.totales, resultado.totales);
  assert.equal(reporte.mensaje, null);
});

test("HU-23: con familia o producto responde una fila por producto, sin la columna familia", async () => {
  const resultado = {
    filas: [
      {
        producto: "Halcón Milenario",
        sku: "LEG-001",
        estado: "activo",
        existencias: 3,
        existenciaMinima: 2,
        costoUnitario: 120,
        valor: 360,
        unidadesVendidas: 1,
      },
    ],
    totales: { existencias: 3, valor: 360, unidadesVendidas: 1 },
  };
  const { servicio, consultas } = crearServicio({ inventarioValorizado: resultado });

  const reporte = await servicio.generar("inventario-valorizado", { ...PERIODO, familia: " Legos ", producto: "leg-001" });
  assert.deepEqual(consultas.at(-1), ["inventarioValorizado", { ...PERIODO, familia: "Legos", producto: "LEG-001" }]);
  // La pantalla sabe que la familia está abierta porque las filas no traen la columna familia
  assert.ok(!Object.hasOwn(reporte.filas[0], "familia"));
  assert.deepEqual(reporte.filas, resultado.filas);

  await assert.rejects(servicio.generar("inventario-valorizado", { ...PERIODO, cliente: "ana@correo.test" }), EntradaInvalida);
});

test("HU-23: sin productos responde un mensaje que dice qué se filtró", async () => {
  const { servicio } = crearServicio({ inventarioValorizado: { filas: [], totales: null } });

  const porFamilia = await servicio.generar("inventario-valorizado", { ...PERIODO, familia: "Peluches" });
  assert.deepEqual(porFamilia.filas, []);
  assert.equal(porFamilia.mensaje, "No hay productos en el inventario de Peluches.");

  const porProducto = await servicio.generar("inventario-valorizado", { ...PERIODO, producto: "nada-1" });
  assert.equal(porProducto.mensaje, "No hay ningún producto con el código NADA-1 en el inventario.");
});

test("HU-23: los productos bajo su existencia mínima se filtran solo por familia", async () => {
  const resultado = {
    filas: [
      { producto: "Goku", sku: "FUN-001", familia: "Funko Pop", existencias: 1, existenciaMinima: 5, faltan: 4, unidadesVendidas: 6 },
      { producto: "Miku", sku: "ANI-001", familia: "Coleccionables", existencias: 2, existenciaMinima: 2, faltan: 0, unidadesVendidas: 0 },
    ],
    totales: { faltan: 4, unidadesVendidas: 6, productos: 2 },
  };
  const { servicio, consultas } = crearServicio({ productosBajoMinimo: resultado });

  const reporte = await servicio.generar("productos-bajo-minimo", PERIODO);
  assert.equal(reporte.titulo, "Productos bajo su existencia mínima");
  assert.deepEqual(consultas.at(-1), ["productosBajoMinimo", { ...PERIODO, familia: null }]);
  assert.deepEqual(reporte.filas, resultado.filas);

  await assert.rejects(servicio.generar("productos-bajo-minimo", { ...PERIODO, producto: "FUN-001" }), EntradaInvalida);
});

test("HU-23: si ningún producto está bajo su mínimo, lo dice", async () => {
  const { servicio } = crearServicio({ productosBajoMinimo: { filas: [], totales: null } });

  const todos = await servicio.generar("productos-bajo-minimo", PERIODO);
  assert.deepEqual(todos.filas, []);
  assert.equal(todos.mensaje, "Ningún producto está en su existencia mínima o por debajo.");

  const deUnaFamilia = await servicio.generar("productos-bajo-minimo", { ...PERIODO, familia: "Legos" });
  assert.equal(deUnaFamilia.mensaje, "Ningún producto de Legos está en su existencia mínima o por debajo.");
});

// Contra la base de datos real, con los datos de prueba de volumen. Si no hay base, se salta.

// Lo vendido en el período por SKU, directo sobre las líneas de los pedidos
async function vendidasPorSku(pool, { desde, hasta }) {
  const { rows } = await pool.query(
    `SELECT a.sku, sum(a.cantidad_solicitada) AS unidades
       FROM pedidos.agrega a
       JOIN pedidos.pedido pe USING (correo_cliente, num_carrito)
      WHERE (pe.fecha_pedido_realizado AT TIME ZONE 'America/Costa_Rica')::date BETWEEN $1::date AND $2::date
        AND NOT EXISTS (SELECT 1 FROM reportes.v_estado_pedido e
                         WHERE e.correo_cliente = pe.correo_cliente AND e.num_carrito = pe.num_carrito
                           AND e.estado = 'cancelado')
      GROUP BY a.sku`,
    [desde, hasta]
  );
  return new Map(rows.map((fila) => [fila.sku, Number(fila.unidades)]));
}

// Los productos que no están eliminados, con su costo total de hoy, directo sobre las tablas
async function productosDeHoy(pool) {
  const { rows } = await pool.query(
    `SELECT p.sku, p.nombre, p.categoria AS familia, p.stock, p.estado, p.existencia_minima,
            round(p.item * (1 + coalesce(p.importacion, f.importacion) / 100), 2) AS costo
       FROM catalogo.producto p
       JOIN catalogo.familia f ON f.nombre = p.categoria
      WHERE p.estado <> 'eliminado'`
  );
  return rows;
}

test("HU-23 en la base: cada familia suma el valor, las existencias y lo vendido de sus productos", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const vendidas = await vendidasPorSku(pool, PERIODO_CON_VENTAS);
  const esperado = new Map();
  for (const p of await productosDeHoy(pool)) {
    const familia = esperado.get(p.familia) ?? { productos: 0, existencias: 0, valor: 0, unidades: 0, bajoMinimo: 0 };
    familia.productos += 1;
    familia.existencias += p.stock;
    familia.valor += p.stock * centavos(p.costo);
    familia.unidades += vendidas.get(p.sku) ?? 0;
    const minimo = p.existencia_minima;
    if (p.estado === "activo" && minimo > 0 && p.stock <= minimo) familia.bajoMinimo += 1;
    esperado.set(p.familia, familia);
  }

  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.inventarioValorizado(PERIODO_CON_VENTAS);

  assert.equal(filas.length, esperado.size);
  for (const fila of filas) {
    const otra = esperado.get(fila.familia);
    assert.equal(fila.productos, otra.productos, `productos de ${fila.familia}`);
    assert.equal(fila.existencias, otra.existencias, `existencias de ${fila.familia}`);
    assert.equal(centavos(fila.valor), otra.valor, `valor de ${fila.familia}`);
    assert.equal(fila.unidadesVendidas, otra.unidades, `unidades vendidas de ${fila.familia}`);
    assert.equal(fila.bajoMinimo, otra.bajoMinimo, `bajo mínimo de ${fila.familia}`);
  }
  assert.ok(filas.every((fila, i) => i === 0 || filas[i - 1].valor >= fila.valor), "de mayor a menor valor");
  assert.equal(centavos(totales.valor), [...esperado.values()].reduce((suma, f) => suma + f.valor, 0));
  assert.equal(totales.existencias, filas.reduce((suma, fila) => suma + fila.existencias, 0));
});

test("HU-23 en la base: una familia se abre por producto con las existencias de catalogo.producto (RF-45)", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const repositorio = new ReportesRepository({ pool });
  const { filas: familias } = await repositorio.inventarioValorizado(PERIODO_CON_VENTAS);
  const [deLaFamilia] = familias;
  const vendidas = await vendidasPorSku(pool, PERIODO_CON_VENTAS);
  const esperado = new Map(
    (await productosDeHoy(pool)).filter((p) => p.familia === deLaFamilia.familia).map((p) => [p.sku, p])
  );

  const { filas, totales } = await repositorio.inventarioValorizado({ ...PERIODO_CON_VENTAS, familia: deLaFamilia.familia });
  assert.equal(filas.length, esperado.size);
  for (const fila of filas) {
    const otra = esperado.get(fila.sku);
    assert.equal(fila.existencias, otra.stock, `existencias de ${fila.sku}`);
    assert.equal(fila.estado, otra.estado, `estado de ${fila.sku}`);
    assert.equal(fila.existenciaMinima, otra.existencia_minima, `mínimo de ${fila.sku}`);
    assert.equal(centavos(fila.costoUnitario), centavos(otra.costo), `costo de ${fila.sku}`);
    assert.equal(centavos(fila.valor), otra.stock * centavos(otra.costo), `valor de ${fila.sku}`);
    assert.equal(fila.unidadesVendidas, vendidas.get(fila.sku) ?? 0, `unidades vendidas de ${fila.sku}`);
  }
  // Los productos suman lo mismo que la fila de su familia
  assert.deepEqual(totales, {
    existencias: deLaFamilia.existencias,
    valor: deLaFamilia.valor,
    unidadesVendidas: deLaFamilia.unidadesVendidas,
  });

  // Un producto solo
  const [uno] = filas;
  const soloUno = await repositorio.inventarioValorizado({ ...PERIODO_CON_VENTAS, producto: uno.sku });
  assert.deepEqual(soloUno.filas, [uno]);
});

test("HU-23 en la base: bajo mínimo son los activos con el stock en su mínimo o por debajo", async (t) => {
  const pool = await conectarALaBase(t);
  if (!pool) return;

  const esperado = new Map(
    (await productosDeHoy(pool))
      .filter((p) => p.estado === "activo" && p.existencia_minima > 0 && p.stock <= p.existencia_minima)
      .map((p) => [p.sku, p])
  );
  const repositorio = new ReportesRepository({ pool });
  const { filas, totales } = await repositorio.productosBajoMinimo(PERIODO_CON_VENTAS);

  assert.ok(filas.length > 0, "la semilla tiene productos en su mínimo");
  assert.deepEqual(filas.map((fila) => fila.sku).sort(), [...esperado.keys()].sort());
  for (const fila of filas) {
    const otra = esperado.get(fila.sku);
    assert.equal(fila.faltan, Math.max(otra.existencia_minima - otra.stock, 0), `faltan de ${fila.sku}`);
  }
  assert.ok(
    filas.every((fila, i) => i === 0 || filas[i - 1].faltan > fila.faltan
      || (filas[i - 1].faltan === fila.faltan && filas[i - 1].existencias <= fila.existencias)),
    "los que más faltan primero, después los de menos existencias"
  );
  assert.equal(totales.productos, filas.length);
});
