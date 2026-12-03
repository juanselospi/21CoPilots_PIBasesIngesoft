/**
 * Dirección de Costa Rica en cuatro partes: provincia (una de las 7), cantón,
 * distrito y dirección exacta (las señas). La comparten el registro, "Mi
 * cuenta", el checkout y los pedidos manuales. En la API viaja como
 * `direccion: { provincia, canton, distrito, exacta }`, y cada parte con
 * problemas se marca con su nombre en `detalles.campos`.
 */

export const PROVINCIAS = Object.freeze([
  "San José",
  "Alajuela",
  "Cartago",
  "Heredia",
  "Guanacaste",
  "Puntarenas",
  "Limón",
]);

export const LIMITES_DE_LA_DIRECCION = Object.freeze({ canton: 60, distrito: 60, exacta: 500 });

// Para comparar sin importar mayúsculas ni tildes: «san jose» es San José
const sinTildes = (valor) => valor.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const PROVINCIA_POR_CLAVE = new Map(PROVINCIAS.map((provincia) => [sinTildes(provincia), provincia]));

const limpio = (valor) => (typeof valor === "string" ? valor.trim() || null : null);

/**
 * Revisa la dirección y anota en `validacion` cada parte que tiene problemas.
 * @returns la dirección limpia, con la provincia escrita como en PROVINCIAS
 */
export function leerDireccion(datos, validacion) {
  const partes = datos !== null && typeof datos === "object" && !Array.isArray(datos) ? datos : {};
  const escrita = limpio(partes.provincia);
  const provincia = escrita ? PROVINCIA_POR_CLAVE.get(sinTildes(escrita)) ?? null : null;
  const direccion = {
    provincia,
    canton: limpio(partes.canton),
    distrito: limpio(partes.distrito),
    exacta: limpio(partes.exacta),
  };

  if (!escrita) validacion.anotar("provincia", "Elija la provincia.");
  else if (!provincia) validacion.anotar("provincia", `La provincia tiene que ser una de: ${PROVINCIAS.join(", ")}.`);

  revisarTexto(validacion, "canton", direccion.canton, "Indique el cantón.", "El cantón");
  revisarTexto(validacion, "distrito", direccion.distrito, "Indique el distrito.", "El distrito");
  revisarTexto(validacion, "exacta", direccion.exacta, "Indique la dirección exacta.", "La dirección exacta");

  return direccion;
}

function revisarTexto(validacion, campo, valor, siFalta, nombre) {
  if (!valor) validacion.anotar(campo, siFalta);
  else if (valor.length > LIMITES_DE_LA_DIRECCION[campo]) {
    validacion.anotar(campo, `${nombre} no puede pasar de ${LIMITES_DE_LA_DIRECCION[campo]} caracteres.`);
  }
}

/**
 * La dirección guardada en las columnas provincia, canton, distrito y
 * direccion_exacta, o null si no hay. Una dirección anterior a la migración
 * 030 trae solo la exacta, con las otras tres partes en null.
 */
export function direccionDeLaFila(fila) {
  if (!fila.provincia && !fila.direccion_exacta) return null;
  return {
    provincia: fila.provincia ?? null,
    canton: fila.canton ?? null,
    distrito: fila.distrito ?? null,
    exacta: fila.direccion_exacta ?? null,
  };
}

/** Los valores para las columnas provincia, canton, distrito y direccion_exacta, en ese orden. */
export function columnasDeLaDireccion(direccion) {
  return [direccion?.provincia ?? null, direccion?.canton ?? null, direccion?.distrito ?? null, direccion?.exacta ?? null];
}
