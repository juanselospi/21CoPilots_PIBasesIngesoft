/**
 * DTO + Mapper de reportes.
 */

/** Una entrada del menú de reportes. */
export const aReporteDisponible = ({ clave, titulo, filtros }) => ({ clave, titulo, filtros });

/**
 * Las filas van en `datos`, igual que los listados, y lo demás en `meta`:
 * el período, los filtros aplicados, los totales y el mensaje si no hay datos.
 */
export const aRespuestaDeReporte = ({ clave, titulo, filtros, filas, totales, mensaje }) => {
  const { desde, hasta, ...otros } = filtros;
  return {
    datos: filas,
    meta: {
      reporte: clave,
      titulo,
      desde,
      hasta,
      filtros: otros,
      total: filas.length,
      totales,
      moneda: "USD",
      mensaje,
    },
  };
};
