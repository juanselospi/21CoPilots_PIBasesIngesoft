/**
 * Los reportes que ofrece el panel. Cada uno dice qué filtros acepta y cómo
 * se consulta; las rutas, la validación del período y el caso vacío son
 * los mismos para todos.
 *
 * Una entrada se ve así:
 *   {
 *     clave: "ventas-por-cliente",          va en la ruta: GET /api/reportes/ventas-por-cliente
 *     titulo: "Ventas por cliente",
 *     filtros: [FILTROS.cliente, FILTROS.top],
 *     consultar: (repositorio, filtros) => repositorio.ventasPorCliente(filtros),
 *       // devuelve { filas, totales? }; las cuentas se hacen en la base, no aquí
 *     mensajeSinDatos?: (filtros) => "…",  por si el mensaje general no le queda
 *   }
 */

export const REPORTES = Object.freeze([]);
