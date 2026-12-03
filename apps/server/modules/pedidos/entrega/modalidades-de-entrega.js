/**
 * Modalidades de entrega y lo que suman al pedido (RF-62, RN-16).
 *
 * El monto de cada una vive en pedidos.tarifa_envio; aquí está lo que no
 * cambia: el nombre que ve el cliente y si hace falta una dirección.
 */

import { crearValidacion } from "../../../shared/validacion/validar-campos.js";
import { leerDireccion } from "../../clientes/direccion.js";

export const MODALIDADES = Object.freeze({
  mensajero: { nombre: "Mensajero", exigeDireccion: true },
  uber_flash: { nombre: "Uber Flash", exigeDireccion: true },
  correos_cr: { nombre: "Correos de Costa Rica", exigeDireccion: true },
  // El cliente lo recoge con el negocio, no hay a dónde enviarlo
  entrega_personal: { nombre: "Entrega personal", exigeDireccion: false },
});

/**
 * Revisa la modalidad y la dirección de entrega, que va en cuatro partes
 * (clientes/direccion.js) y solo se pide si la modalidad envía el pedido.
 * @returns la modalidad y la dirección listas para guardar en el pedido
 * @throws {EntradaInvalida} con cada campo que tiene problemas y su mensaje
 */
export function validarEntrega({ modalidadEntrega, direccion } = {}) {
  const validacion = crearValidacion();
  const modalidad = MODALIDADES[modalidadEntrega];

  let direccionLimpia = null;
  if (!modalidad) {
    validacion.anotar(
      "modalidadEntrega",
      `La modalidad de entrega tiene que ser una de: ${Object.keys(MODALIDADES).join(", ")}.`
    );
  } else if (modalidad.exigeDireccion) {
    direccionLimpia = leerDireccion(direccion, validacion);
  }
  validacion.lanzarSiHayProblemas();

  return { modalidadEntrega, direccion: direccionLimpia };
}

/** Pasa a otra validación los problemas de la entrega, cada uno en su campo. */
export function anotarProblemasDeEntrega(error, validacion) {
  for (const { campo, mensaje } of error.detalles.errores) validacion.anotar(campo, mensaje);
}

// Por ahora el envío se suma sin impuesto; falta confirmarlo con el cliente
// junto con los montos de las tarifas.
export function totalConEntrega({ subtotal, impuesto, costoEntrega }) {
  return redondear(subtotal + impuesto + costoEntrega);
}

const redondear = (monto) => Math.round((monto + Number.EPSILON) * 100) / 100;
