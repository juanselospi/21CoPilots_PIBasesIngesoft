import test from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { ContactoService } from "./contacto.service.js";
import { ContactoController } from "./contacto.controller.js";
import { crearRutasDeContacto } from "./contacto.routes.js";
import { crearLimiteDeEnvios } from "./limite-de-envios.js";
import { correoDeContacto } from "./correo-de-contacto.js";
import { validarMensajeDeContacto, LIMITES_DEL_CONTACTO } from "./validar-mensaje-de-contacto.js";
import { manejadorDeErrores } from "../../shared/http/manejador-de-errores.js";
import {
  CorreoNoEnviado,
  DemasiadosMensajes,
  EntradaInvalida,
} from "../../shared/errores/errores-de-dominio.js";

const NEGOCIO = "negocio@dchobbies.test";
const MENSAJE = {
  nombre: "Ana Mora",
  correo: "Ana@Correo.test",
  asunto: "¿Tienen el Lego 42115?",
  mensaje: "Hola, quería saber si les va a entrar.\nGracias.",
};

// Un reloj que se mueve a mano, para probar la ventana sin esperar
function crearReloj() {
  let ahora = Date.parse("2026-12-02T10:00:00Z");
  return { ahora: () => ahora, avanzarMinutos: (minutos) => (ahora += minutos * 60 * 1000) };
}

function crearServicio({ porPersona = 3, enTotal = 30, fallar = false, reloj = crearReloj() } = {}) {
  const enviados = [];
  const enviadorDeCorreo = {
    enviar: async (correo) => {
      if (fallar) throw new Error("SMTP caído");
      enviados.push(correo);
    },
  };
  const servicio = new ContactoService({
    enviadorDeCorreo,
    correoDelNegocio: NEGOCIO,
    limitePorPersona: crearLimiteDeEnvios({ maximo: porPersona, ventanaMinutos: 60, ahora: reloj.ahora }),
    limiteEnTotal: crearLimiteDeEnvios({ maximo: enTotal, ventanaMinutos: 60, ahora: reloj.ahora }),
  });
  return { servicio, enviados, reloj };
}

// Validación

test("RF-56: sin datos responde todos los campos que faltan a la vez", () => {
  assert.throws(
    () => validarMensajeDeContacto({}),
    (error) => {
      assert.ok(error instanceof EntradaInvalida);
      assert.deepEqual(error.detalles.campos, ["nombre", "correo", "asunto", "mensaje"]);
      return true;
    }
  );
});

test("RF-56: un correo mal escrito y textos demasiado largos se rechazan juntos", () => {
  assert.throws(
    () =>
      validarMensajeDeContacto({
        ...MENSAJE,
        correo: "ana@correo",
        asunto: "a".repeat(LIMITES_DEL_CONTACTO.asunto + 1),
        mensaje: "m".repeat(LIMITES_DEL_CONTACTO.mensaje + 1),
      }),
    (error) => {
      assert.deepEqual(error.detalles.campos, ["correo", "asunto", "mensaje"]);
      return true;
    }
  );
});

test("limpia los datos: correo en minúsculas y el asunto en una sola línea", () => {
  const limpio = validarMensajeDeContacto({ ...MENSAJE, asunto: "  Hola\r\nBcc: otro@correo.test  " });

  assert.equal(limpio.correo, "ana@correo.test");
  assert.equal(limpio.asunto, "Hola Bcc: otro@correo.test");
  // El mensaje conserva sus saltos de línea
  assert.equal(limpio.mensaje, MENSAJE.mensaje);
});

// Correo

test("el correo va al negocio, las respuestas a quien escribió y el HTML no trae etiquetas ajenas", () => {
  const correo = correoDeContacto({ para: NEGOCIO, ...MENSAJE, mensaje: "<script>alert(1)</script>" });

  assert.equal(correo.para, NEGOCIO);
  assert.equal(correo.responderA, MENSAJE.correo);
  assert.equal(correo.asunto, `Contacto desde la tienda: ${MENSAJE.asunto}`);
  assert.ok(correo.texto.includes("<script>alert(1)</script>"));
  assert.ok(!correo.html.includes("<script>"));
  assert.ok(correo.html.includes("&lt;script&gt;"));
});

// Servicio

test("PB-04: un mensaje de la tienda llega al correo del negocio con los datos de quien escribió", async () => {
  const { servicio, enviados } = crearServicio();

  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" });

  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].para, NEGOCIO);
  assert.equal(enviados[0].responderA, "ana@correo.test");
  assert.ok(enviados[0].texto.includes("Ana Mora"));
  assert.ok(enviados[0].texto.includes(MENSAJE.mensaje));
});

test("un mensaje inválido no manda nada", async () => {
  const { servicio, enviados } = crearServicio();

  await assert.rejects(servicio.enviarMensaje({ ...MENSAJE, mensaje: " " }, { origen: "10.0.0.1" }), EntradaInvalida);
  assert.equal(enviados.length, 0);
});

test("la misma persona no puede pasar del máximo; pasada la ventana puede volver a escribir", async () => {
  const { servicio, enviados, reloj } = crearServicio({ porPersona: 2 });

  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" });
  reloj.avanzarMinutos(10);
  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" });
  await assert.rejects(servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" }), (error) => {
    assert.ok(error instanceof DemasiadosMensajes);
    // El primero sale de la ventana 50 minutos después
    assert.equal(error.detalles.reintentarEnSegundos, 50 * 60);
    return true;
  });
  // Otra persona sí puede
  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.2" });

  reloj.avanzarMinutos(50);
  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" });
  assert.equal(enviados.length, 4);
});

test("entre todos tampoco se puede pasar del máximo, aunque cada uno escriba una vez", async () => {
  const { servicio, enviados } = crearServicio({ enTotal: 2 });

  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" });
  await servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.2" });
  await assert.rejects(servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.3" }), DemasiadosMensajes);
  assert.equal(enviados.length, 2);
});

test("si el correo no sale responde que se intente más tarde, y ese intento no cuenta", async () => {
  const reloj = crearReloj();
  const caido = crearServicio({ porPersona: 1, fallar: true, reloj });
  const errores = [];
  const original = console.error;
  console.error = (texto) => errores.push(texto);
  try {
    await assert.rejects(caido.servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" }), CorreoNoEnviado);
  } finally {
    console.error = original;
  }
  // En el log no queda lo que escribió la persona
  assert.ok(errores.every((texto) => !texto.includes(MENSAJE.mensaje)));
  await assert.rejects(caido.servicio.enviarMensaje(MENSAJE, { origen: "10.0.0.1" }), CorreoNoEnviado);
});

// Ruta

async function levantarServidor(servicio) {
  const aplicacion = express();
  aplicacion.use(express.json());
  aplicacion.use("/api/contacto", crearRutasDeContacto(new ContactoController({ servicio })));
  aplicacion.use(manejadorDeErrores);
  const servidor = aplicacion.listen(0);
  await new Promise((resolver) => servidor.once("listening", resolver));
  return {
    enviar: async (cuerpo) => {
      const respuesta = await fetch(`http://localhost:${servidor.address().port}/api/contacto`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      return { estado: respuesta.status, cuerpo: await respuesta.json() };
    },
    cerrar: () => new Promise((resolver) => servidor.close(resolver)),
  };
}

test("POST /api/contacto es pública: 202 al enviar, 400 con los campos y 429 al pasar el límite", async (t) => {
  const { servicio, enviados } = crearServicio({ porPersona: 1 });
  const { enviar, cerrar } = await levantarServidor(servicio);
  t.after(cerrar);

  const enviado = await enviar(MENSAJE);
  assert.equal(enviado.estado, 202);
  assert.ok(enviado.cuerpo.datos.mensaje);
  assert.equal(enviados.length, 1);

  const invalido = await enviar({ nombre: "Ana" });
  assert.equal(invalido.estado, 400);
  assert.deepEqual(invalido.cuerpo.error.detalles.campos, ["correo", "asunto", "mensaje"]);

  const repetido = await enviar(MENSAJE);
  assert.equal(repetido.estado, 429);
  assert.equal(repetido.cuerpo.error.codigo, "DEMASIADOS_MENSAJES");
});

test("POST /api/contacto responde 503 si el correo no sale", async (t) => {
  const { servicio } = crearServicio({ fallar: true });
  const { enviar, cerrar } = await levantarServidor(servicio);
  t.after(cerrar);
  const original = console.error;
  console.error = () => {};
  t.after(() => (console.error = original));

  const respuesta = await enviar(MENSAJE);

  assert.equal(respuesta.estado, 503);
  assert.equal(respuesta.cuerpo.error.codigo, "CORREO_NO_ENVIADO");
});
