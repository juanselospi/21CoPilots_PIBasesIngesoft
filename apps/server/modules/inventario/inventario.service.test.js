import test from "node:test";
import assert from "node:assert/strict";

import { InventarioService } from "./inventario.service.js";

// Base falsa con el stock y la existencia mínima de cada producto (2 si no
// se indica); filtra igual que bajo_minimo en reportes.v_existencias.
function crearServicio(stock, minimos = {}) {
  const minimoDe = (sku) => minimos[sku] ?? 2;
  const repositorio = {
    listarExistenciasBajas: async () =>
      Object.entries(stock)
        .filter(([sku, existencias]) => minimoDe(sku) > 0 && existencias <= minimoDe(sku))
        .sort(([, a], [, b]) => a - b)
        .map(([sku, existencias]) => ({
          sku,
          nombre: sku,
          familia: "Legos",
          existencias,
          existenciaMinima: minimoDe(sku),
          admiteContrapedido: false,
        })),
  };
  return new InventarioService({ repositorio, umbralDeExistenciasBajas: 2 });
}

test("C-31: un producto con existencia mínima 5 y 3 unidades aparece en las alertas", async () => {
  const servicio = crearServicio({ "LEG-001": 3, "PKM-001": 3 }, { "LEG-001": 5 });
  const { umbral, productos } = await servicio.listarAlertas();

  assert.equal(umbral, 2, "meta.umbral sigue siendo el valor por defecto");
  assert.deepEqual(productos.map((p) => [p.sku, p.existenciaMinima]), [["LEG-001", 5]]);
});

test("C-31: un producto con existencia mínima 0 nunca aparece en las alertas", async () => {
  const servicio = crearServicio({ "LEG-001": 0 }, { "LEG-001": 0 });

  assert.deepEqual((await servicio.listarAlertas()).productos, []);
});

test("RN-04: un producto que queda en 2 unidades aparece en las alertas", async () => {
  const stock = { "LEG-001": 3, "PKM-001": 10 };
  const servicio = crearServicio(stock);
  assert.deepEqual((await servicio.listarAlertas()).productos, []);

  stock["LEG-001"] -= 1; // se vende una unidad
  const { umbral, productos } = await servicio.listarAlertas();

  assert.equal(umbral, 2);
  assert.deepEqual(productos.map((p) => p.sku), ["LEG-001"]);
});

test("HU-08: un ingreso que sube el stock sobre el umbral quita la alerta", async () => {
  const stock = { "LEG-001": 2 };
  const servicio = crearServicio(stock);

  stock["LEG-001"] += 10; // ingreso de mercancía

  assert.deepEqual((await servicio.listarAlertas()).productos, []);
});

test("los más urgentes salen primero", async () => {
  const servicio = crearServicio({ "LEG-001": 2, "PKM-001": 0, "FUN-001": 1 });

  assert.deepEqual((await servicio.listarAlertas()).productos.map((p) => p.sku), ["PKM-001", "FUN-001", "LEG-001"]);
});
