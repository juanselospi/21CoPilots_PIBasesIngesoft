/**
 * El número de comprobante que da el cliente al pagar con SINPE Móvil. El
 * administrador lo busca en la cuenta del negocio antes de confirmar el pago.
 */

const COMPROBANTE = /^[A-Za-z0-9-]{4,50}$/;

/** El mensaje si el comprobante no sirve, o null. Llega ya sin espacios en los extremos. */
export function problemaDelComprobante(comprobante) {
  if (!comprobante) return "Indique el número de comprobante de SINPE Móvil.";
  if (!COMPROBANTE.test(comprobante)) return "El comprobante tiene que tener de 4 a 50 letras, números o guiones.";
  return null;
}
