/**
 * Revisa el filtro de GET /, los pedidos del cliente con sesion.
 */

import { crearValidacion, texto } from "../../../shared/validacion/validar-campos.js";
import { ESTADOS } from "../estados/maquina-de-estados.js";

const ESTADOS_VALIDOS = Object.values(ESTADOS);

// Sin estado salen todos, que es el filtro "Todos" de la pantalla
export function validarConsultaDeMisPedidos(consulta = {}) {
  const validacion = crearValidacion();
  const valor = consulta.estado;

  if (valor === undefined) return { estado: null };
  if (typeof valor !== "string") {
    validacion.anotar("estado", `"estado" solo puede venir una vez.`);
    validacion.lanzarSiHayProblemas();
  }

  const estado = texto(valor)?.toLowerCase() ?? null;
  if (estado !== null && !ESTADOS_VALIDOS.includes(estado)) {
    validacion.anotar("estado", `"estado" tiene que ser uno de: ${ESTADOS_VALIDOS.join(", ")}.`);
  }
  validacion.lanzarSiHayProblemas();
  return { estado };
}
