/**
 * Reglas de las existencias y el contrapedido de un producto.
 */

const MAXIMO_DE_EXISTENCIAS = 2_147_483_647; // INTEGER

export function problemaDeLasExistencias(existencias) {
  if (!Number.isInteger(existencias) || existencias < 0 || existencias > MAXIMO_DE_EXISTENCIAS) {
    return "Las existencias tienen que ser un número entero de 0 o más.";
  }
  return null;
}

// C-31: el número en que avisa la alerta de existencias bajas; 0 = sin aviso
export function problemaDeLaExistenciaMinima(existenciaMinima) {
  if (!Number.isInteger(existenciaMinima) || existenciaMinima < 0 || existenciaMinima > MAXIMO_DE_EXISTENCIAS) {
    return "La existencia mínima tiene que ser un número entero de 0 o más (0 = sin aviso).";
  }
  return null;
}

export function problemaDelContrapedido(admiteContrapedido) {
  if (typeof admiteContrapedido !== "boolean") {
    return "Indique si el producto admite contrapedido.";
  }
  return null;
}
