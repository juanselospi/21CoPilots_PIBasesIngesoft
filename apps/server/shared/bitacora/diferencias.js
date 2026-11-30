/**
 * Lo que cambió entre dos versiones de algo, para guardarlo en la bitácora
 * con el valor anterior y el nuevo. Solo se miran los campos indicados.
 * @returns `{ valorAnterior, valorNuevo }` con solo los campos que cambiaron, o null si no cambió nada
 */
export function diferencias(anterior, nuevo, campos) {
  const cambiados = campos.filter((campo) => JSON.stringify(anterior?.[campo] ?? null) !== JSON.stringify(nuevo?.[campo] ?? null));
  if (cambiados.length === 0) return null;
  return {
    valorAnterior: Object.fromEntries(cambiados.map((campo) => [campo, anterior?.[campo] ?? null])),
    valorNuevo: Object.fromEntries(cambiados.map((campo) => [campo, nuevo?.[campo] ?? null])),
  };
}
