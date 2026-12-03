import test from "node:test";
import assert from "node:assert/strict";

import { validarEntrega, totalConEntrega } from "./modalidades-de-entrega.js";
import { EntradaInvalida } from "../../../shared/errores/errores-de-dominio.js";

const HEREDIA = Object.freeze({ provincia: "Heredia", canton: "Heredia", distrito: "Heredia", exacta: "Del parque 100 m sur" });

test("una modalidad con envío exige la dirección en cuatro partes y las limpia", () => {
  const direccion = { provincia: "heredia", canton: " Heredia ", distrito: "Heredia", exacta: "  Del parque 100 m sur " };
  assert.deepEqual(validarEntrega({ modalidadEntrega: "mensajero", direccion }), {
    modalidadEntrega: "mensajero",
    direccion: HEREDIA,
  });
});

test("sin dirección, una modalidad con envío marca cada parte que falta", () => {
  for (const modalidadEntrega of ["mensajero", "uber_flash", "correos_cr"]) {
    assert.throws(() => validarEntrega({ modalidadEntrega, direccion: "Heredia centro" }), (error) => {
      assert.ok(error instanceof EntradaInvalida);
      assert.deepEqual(error.detalles.campos, ["provincia", "canton", "distrito", "exacta"]);
      return true;
    });
  }
});

test("cada parte de la dirección tiene su propio mensaje", () => {
  assert.throws(
    () => validarEntrega({ modalidadEntrega: "mensajero", direccion: { ...HEREDIA, provincia: "Panamá", distrito: " " } }),
    (error) => {
      assert.deepEqual(error.detalles.errores, [
        { campo: "provincia", mensaje: "La provincia tiene que ser una de: San José, Alajuela, Cartago, Heredia, Guanacaste, Puntarenas, Limón." },
        { campo: "distrito", mensaje: "Indique el distrito." },
      ]);
      return true;
    }
  );
});

test("la entrega personal no exige dirección y no la guarda", () => {
  assert.deepEqual(validarEntrega({ modalidadEntrega: "entrega_personal" }), {
    modalidadEntrega: "entrega_personal",
    direccion: null,
  });
  assert.equal(validarEntrega({ modalidadEntrega: "entrega_personal", direccion: HEREDIA }).direccion, null);
});

test("una modalidad que no existe se rechaza en el campo modalidadEntrega", () => {
  for (const modalidadEntrega of [undefined, "dron", ""]) {
    assert.throws(() => validarEntrega({ modalidadEntrega, direccion: HEREDIA }), (error) => {
      assert.deepEqual(error.detalles.campos, ["modalidadEntrega"]);
      return true;
    });
  }
});

test("RN-16: el costo de entrega se suma al total", () => {
  assert.equal(totalConEntrega({ subtotal: 100, impuesto: 13, costoEntrega: 3.5 }), 116.5);
  assert.equal(totalConEntrega({ subtotal: 49.99, impuesto: 6.4987, costoEntrega: 0 }), 56.49);
});
