/**
 * Revisa el cuerpo de POST /admin/:correo/:numCarrito/pagos/:numReferencia/rechazo.
 */

import { crearValidacion, texto } from "../../../shared/validacion/validar-campos.js";

const LARGO_MAXIMO = 300;

/** @returns el motivo, sin espacios en los extremos */
export function validarRechazoDePago(datos = {}) {
  const validacion = crearValidacion();
  const motivo = texto(datos?.motivo);

  if (!motivo) validacion.anotar("motivo", "Indique por qué se rechaza el pago; el cliente lo va a ver.");
  else if (motivo.length > LARGO_MAXIMO) validacion.anotar("motivo", `El motivo no puede pasar de ${LARGO_MAXIMO} caracteres.`);

  validacion.lanzarSiHayProblemas();
  return motivo;
}
