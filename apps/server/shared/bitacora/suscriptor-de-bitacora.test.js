import test from "node:test";
import assert from "node:assert/strict";

import { registrarSuscriptorDeBitacora, aRegistro, EVENTOS_DE_LA_BITACORA } from "./suscriptor-de-bitacora.js";
import { BusDeEventos } from "../eventos/bus-de-eventos.js";
import { EVENTOS } from "../eventos/eventos-de-dominio.js";

function crearBus() {
  const bus = new BusDeEventos();
  const guardados = [];
  registrarSuscriptorDeBitacora(bus, { guardar: async (registro) => guardados.push(registro) });
  return { bus, guardados };
}

test("RF-52: un cambio de margen se guarda con usuario, entidad, valor anterior y nuevo", async () => {
  const { bus, guardados } = crearBus();

  await bus.publicar(EVENTOS.PARAMETRO_MODIFICADO, {
    correoUsuario: "admin@dchobbies.test",
    entidad: "familia",
    entidadId: "Legos",
    valorAnterior: { margenGanancia: 18 },
    valorNuevo: { margenGanancia: 25 },
  });

  assert.deepEqual(guardados, [
    {
      correoUsuario: "admin@dchobbies.test",
      correoIntentado: null,
      ip: null,
      evento: "parametro_modificado",
      entidad: "familia",
      entidadId: "Legos",
      valorAnterior: { margenGanancia: 18 },
      valorNuevo: { margenGanancia: 25 },
    },
  ]);
});

test("escucha los cambios de pedidos, los nuevos incluidos", () => {
  for (const evento of [EVENTOS.PEDIDO_MODIFICADO, EVENTOS.PEDIDO_CREADO_MANUAL, EVENTOS.ESTADO_DE_PEDIDO_CAMBIADO]) {
    assert.ok(EVENTOS_DE_LA_BITACORA.includes(evento), evento);
  }
});

test("un evento sin usuario ni correo intentado no se guarda", async () => {
  const { bus, guardados } = crearBus();

  await bus.publicar(EVENTOS.ACCESO_DENEGADO, { correoUsuario: null, entidad: "ruta", entidadId: "GET /api/x" });

  assert.deepEqual(guardados, []);
});

test("HU-28: un intento con un correo sin cuenta se guarda con el correo que se escribió y la IP", () => {
  const registro = aRegistro(EVENTOS.INICIO_DE_SESION_FALLIDO, {
    correoIntentado: "nadie@correo.test",
    ip: "10.0.0.7",
    entidad: "sesion",
    entidadId: null,
    valorNuevo: { motivo: "correo_sin_cuenta" },
  });

  assert.deepEqual(registro, {
    correoUsuario: null,
    correoIntentado: "nadie@correo.test",
    ip: "10.0.0.7",
    evento: "inicio_sesion_fallido",
    entidad: "sesion",
    entidadId: null,
    valorAnterior: null,
    valorNuevo: { motivo: "correo_sin_cuenta" },
  });
  // Si el correo tiene cuenta, va solo en correoUsuario
  assert.equal(aRegistro(EVENTOS.INICIO_DE_SESION, { correoUsuario: "ana@correo.test", correoIntentado: "ana@correo.test" }).correoIntentado, null);
  for (const evento of [EVENTOS.INICIO_DE_SESION, EVENTOS.INICIO_DE_SESION_FALLIDO, EVENTOS.INICIO_DE_SESION_BLOQUEADO, EVENTOS.CIERRE_DE_SESION]) {
    assert.ok(EVENTOS_DE_LA_BITACORA.includes(evento), evento);
  }
});

test("la alerta de existencias se guarda sobre el producto con lo que trae como valor nuevo", () => {
  const registro = aRegistro(EVENTOS.EXISTENCIAS_BAJAS, {
    correoUsuario: "cliente@correo.test",
    sku: "LEG-001",
    existencias: 2,
    umbral: 2,
  });

  assert.deepEqual(registro, {
    correoUsuario: "cliente@correo.test",
    correoIntentado: null,
    ip: null,
    evento: "existencias_bajas",
    entidad: "producto",
    entidadId: "LEG-001",
    valorAnterior: null,
    valorNuevo: { sku: "LEG-001", existencias: 2, umbral: 2 },
  });
});

test("un evento que no es de auditoría no se guarda", async () => {
  const bus = new BusDeEventos();
  const guardados = [];
  registrarSuscriptorDeBitacora(bus, { guardar: async (registro) => guardados.push(registro) });

  await bus.publicar("otro_evento", { correoUsuario: "admin@dchobbies.test" });

  assert.deepEqual(guardados, []);
});
