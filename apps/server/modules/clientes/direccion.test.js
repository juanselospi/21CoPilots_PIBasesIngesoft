import test from "node:test";
import assert from "node:assert/strict";

import { columnasDeLaDireccion, direccionDeLaFila, leerDireccion } from "./direccion.js";
import { crearValidacion } from "../../shared/validacion/validar-campos.js";

test("la provincia se reconoce sin importar mayúsculas ni tildes", () => {
  const validacion = crearValidacion();
  const direccion = leerDireccion({ provincia: "LIMON", canton: "Pococí", distrito: "Guápiles", exacta: "Frente a la escuela" }, validacion);
  assert.equal(validacion.hayProblemas, false);
  assert.equal(direccion.provincia, "Limón");
});

test("la fila con las cuatro partes se lee como dirección", () => {
  const fila = { provincia: "Cartago", canton: "Cartago", distrito: "Oriental", direccion_exacta: "De la Basílica 300 m este" };
  assert.deepEqual(direccionDeLaFila(fila), {
    provincia: "Cartago",
    canton: "Cartago",
    distrito: "Oriental",
    exacta: "De la Basílica 300 m este",
  });
});

test("una dirección anterior a la 030 llega solo con la dirección exacta", () => {
  const fila = { provincia: null, canton: null, distrito: null, direccion_exacta: "San Pedro, Montes de Oca" };
  assert.deepEqual(direccionDeLaFila(fila), { provincia: null, canton: null, distrito: null, exacta: "San Pedro, Montes de Oca" });
});

test("sin dirección guardada no hay dirección", () => {
  assert.equal(direccionDeLaFila({ provincia: null, canton: null, distrito: null, direccion_exacta: null }), null);
  assert.deepEqual(columnasDeLaDireccion(null), [null, null, null, null]);
});
