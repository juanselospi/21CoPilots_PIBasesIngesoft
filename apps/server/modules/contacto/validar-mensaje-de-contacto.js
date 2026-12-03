/**
 * Revisa el formulario de contacto de la tienda (RF-56). Junta todos los
 * problemas para responderlos de una vez.
 */

import { crearValidacion, texto } from "../../shared/validacion/validar-campos.js";

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LIMITES_DEL_CONTACTO = Object.freeze({
  nombre: 100,
  correo: 255,
  asunto: 150,
  mensaje: 5000,
});

// El nombre y el asunto van en una sola línea: también evita que un salto de
// línea se cuele en los encabezados del correo
const enUnaLinea = (valor) => texto(valor)?.replace(/\s+/g, " ") ?? null;

/** @returns el mensaje limpio, con el correo en minúsculas */
export function validarMensajeDeContacto(datos = {}) {
  const validacion = crearValidacion();
  const nombre = enUnaLinea(datos?.nombre);
  const correo = texto(datos?.correo)?.toLowerCase() ?? null;
  const asunto = enUnaLinea(datos?.asunto);
  const mensaje = texto(datos?.mensaje);

  if (!nombre) validacion.anotar("nombre", "Indique su nombre.");
  else if (nombre.length > LIMITES_DEL_CONTACTO.nombre) {
    validacion.anotar("nombre", `El nombre no puede pasar de ${LIMITES_DEL_CONTACTO.nombre} caracteres.`);
  }

  if (!correo) validacion.anotar("correo", "Indique un correo para responderle.");
  else if (correo.length > LIMITES_DEL_CONTACTO.correo || !CORREO.test(correo)) {
    validacion.anotar("correo", "El correo no es válido.");
  }

  if (!asunto) validacion.anotar("asunto", "Indique el asunto.");
  else if (asunto.length > LIMITES_DEL_CONTACTO.asunto) {
    validacion.anotar("asunto", `El asunto no puede pasar de ${LIMITES_DEL_CONTACTO.asunto} caracteres.`);
  }

  if (!mensaje) validacion.anotar("mensaje", "Escriba su mensaje.");
  else if (mensaje.length > LIMITES_DEL_CONTACTO.mensaje) {
    validacion.anotar("mensaje", `El mensaje no puede pasar de ${LIMITES_DEL_CONTACTO.mensaje} caracteres.`);
  }

  validacion.lanzarSiHayProblemas();
  return { nombre, correo, asunto, mensaje };
}
