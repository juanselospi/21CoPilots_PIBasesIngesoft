import test from "node:test";
import assert from "node:assert/strict";

import { validarCambiosDeContacto } from "./validar-cambios-de-contacto.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";

const HEREDIA = Object.freeze({ provincia: "Heredia", canton: "Heredia", distrito: "Heredia", exacta: "Del parque 100 m sur" });

function camposConProblemas(datos) {
  try {
    validarCambiosDeContacto(datos);
    return [];
  } catch (error) {
    assert.ok(error instanceof EntradaInvalida);
    return error.detalles.campos;
  }
}

test("devuelve solo lo que vino, con la dirección limpia y los teléfonos normalizados", () => {
  assert.deepEqual(
    validarCambiosDeContacto({
      direccion: { provincia: " heredia ", canton: " Heredia", distrito: "Heredia ", exacta: "  Del parque 100 m sur " },
    }),
    { direccion: HEREDIA }
  );
  assert.deepEqual(validarCambiosDeContacto({ telefonos: ["8888 1234", "22220000", "8888-1234"] }), {
    telefonos: ["8888-1234", "2222-0000"],
  });
});

test("la cédula no se cambia desde Mi cuenta", () => {
  assert.deepEqual(camposConProblemas({ cedula: "111111111" }), ["cedula"]);
});

const CASOS = [
  ["cuerpo vacío", {}, ["direccion", "telefonos"]],
  ["dirección vacía", { direccion: " " }, ["provincia", "canton", "distrito", "exacta"]],
  ["provincia que no existe", { direccion: { ...HEREDIA, provincia: "Panamá" } }, ["provincia"]],
  ["cantón en blanco", { direccion: { ...HEREDIA, canton: "  " } }, ["canton"]],
  ["dirección exacta muy larga", { direccion: { ...HEREDIA, exacta: "a".repeat(501) } }, ["exacta"]],
  ["sin teléfonos", { telefonos: [] }, ["telefonos"]],
  ["teléfonos que no son lista", { telefonos: "8888-1234" }, ["telefonos"]],
  ["un teléfono mal escrito", { telefonos: ["8888-1234", "123"] }, ["telefonos"]],
  ["más de cinco teléfonos", { telefonos: Array(6).fill("8888-1234") }, ["telefonos"]],
];

for (const [caso, datos, campos] of CASOS) {
  test(`rechaza: ${caso}`, () => {
    assert.deepEqual(camposConProblemas(datos), campos);
  });
}
