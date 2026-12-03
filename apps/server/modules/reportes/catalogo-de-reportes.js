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

import { FILTROS } from "./validar-consulta-de-reporte.js";

export const REPORTES = Object.freeze([
  {
    clave: "ventas-por-cliente",
    titulo: "Ventas por cliente",
    filtros: [FILTROS.cliente, FILTROS.top],
    consultar: (repositorio, filtros) => repositorio.ventasPorCliente(filtros),
  },
  {
    // Sin filtros responde una fila por familia; con familia, una por cada producto de ella
    clave: "ventas-por-familia",
    titulo: "Ventas por familia",
    filtros: [FILTROS.familia],
    consultar: (repositorio, filtros) => repositorio.ventasPorFamilia(filtros),
  },
  {
    // Sin filtros responde una fila por familia; con familia o producto, una por producto
    clave: "margen-por-familia",
    titulo: "Margen por familia y por producto",
    filtros: [FILTROS.familia, FILTROS.producto],
    consultar: (repositorio, filtros) => repositorio.margen(filtros),
  },
  {
    clave: "ventas-por-periodo",
    titulo: "Ventas por período",
    filtros: [FILTROS.agrupacion, FILTROS.familia, FILTROS.canal],
    consultar: (repositorio, filtros) => repositorio.ventasPorPeriodo(filtros),
  },
  {
    // Sin Top, los 10 primeros por unidades y los 10 primeros por monto
    clave: "productos-mas-vendidos",
    titulo: "Productos más vendidos",
    filtros: [FILTROS.familia, FILTROS.top],
    consultar: (repositorio, filtros) => repositorio.masVendidos(filtros),
  },
  {
    clave: "productos-sin-ventas",
    titulo: "Productos sin ventas",
    filtros: [FILTROS.familia],
    consultar: (repositorio, filtros) => repositorio.sinVentas(filtros),
    mensajeSinDatos: ({ desde, hasta }) =>
      `Todos los productos activos se vendieron al menos una vez entre el ${comoFecha(desde)} y el ${comoFecha(hasta)}.`,
  },
  {
    // La clave que usa la pantalla «Reportes» (apps/client/src/utils/reportes.js)
    clave: "matriz-cliente-familia",
    titulo: "Matriz cliente × familia",
    filtros: [FILTROS.cliente, FILTROS.familia],
    consultar: async (repositorio, filtros) => acomodarMatriz(await repositorio.matrizClientePorFamilia(filtros)),
  },
  {
    // HU-23 (reporte 7): existencias y valor al día de hoy; el período llena las unidades vendidas.
    // Sin filtros responde una fila por familia; con familia o producto, una por producto
    clave: "inventario-valorizado",
    titulo: "Inventario valorizado",
    filtros: [FILTROS.familia, FILTROS.producto],
    consultar: (repositorio, filtros) => repositorio.inventarioValorizado(filtros),
    mensajeSinDatos: ({ familia, producto }) => {
      if (producto !== null) return `No hay ningún producto con el código ${producto} en el inventario.`;
      if (familia !== null) return `No hay productos en el inventario de ${familia}.`;
      return "No hay productos en el inventario.";
    },
  },
  {
    // HU-23 (reporte 7): las alertas de reposición, con lo vendido en el período
    clave: "productos-bajo-minimo",
    titulo: "Productos bajo su existencia mínima",
    filtros: [FILTROS.familia],
    consultar: (repositorio, filtros) => repositorio.productosBajoMinimo(filtros),
    mensajeSinDatos: ({ familia }) =>
      familia === null
        ? "Ningún producto está en su existencia mínima o por debajo."
        : `Ningún producto de ${familia} está en su existencia mínima o por debajo.`,
  },
  {
    // HU-24 (reporte 8): cuenta todos los pedidos del periodo, tambien los cancelados
    clave: "pedidos-por-estado",
    titulo: "Pedidos por estado",
    filtros: [],
    consultar: (repositorio, filtros) => repositorio.pedidosPorEstado(filtros),
    mensajeSinDatos: ({ desde, hasta }) =>
      desde === hasta
        ? `No hay pedidos hechos el ${comoFecha(desde)}.`
        : `No hay pedidos hechos entre el ${comoFecha(desde)} y el ${comoFecha(hasta)}.`,
  },
  {
    // HU-25 (reporte 10): sale de la bitácora, no de las ventas
    clave: "bitacora-de-pedidos",
    titulo: "Bitácora de modificaciones de pedidos",
    filtros: [FILTROS.usuario],
    consultar: (repositorio, filtros) => repositorio.bitacoraDePedidos(filtros),
    mensajeSinDatos: ({ desde, hasta, usuario }) => {
      const quien = usuario ? `${usuario} no modificó` : "Ningún administrador modificó";
      const periodo = desde === hasta ? `el ${comoFecha(desde)}` : `entre el ${comoFecha(desde)} y el ${comoFecha(hasta)}`;
      return `${quien} pedidos ${periodo}.`;
    },
  },
]);

// "2026-11-01" -> "01/11/2026", igual que el mensaje general del servicio
const comoFecha = (iso) => iso.split("-").reverse().join("/");

/**
 * HU-22 (reporte 5): pasa los grupos que calculó la base a una tabla
 * cruzada. No suma nada: las celdas, los totales por fila, por columna y el
 * general vienen de la consulta.
 *   filas:   una por cliente, de mayor a menor total, con el monto de cada
 *            familia (0 si no compró) y su total
 *   totales: las familias en orden alfabético (las columnas), el total de
 *            cada una y el general. `porFamilia` y `total` se llaman igual
 *            que en las filas, así la pantalla los pone al pie de su columna
 * @param grupos `{ correoCliente, nombreCliente, familia, monto }`, con
 *   `correoCliente` o `familia` en null en los totales
 */
export function acomodarMatriz(grupos) {
  const celdas = grupos.filter((g) => g.correoCliente !== null && g.familia !== null);
  if (celdas.length === 0) return { filas: [], totales: null };

  const familias = grupos
    .filter((g) => g.correoCliente === null && g.familia !== null)
    .map((g) => g.familia)
    .sort((a, b) => a.localeCompare(b, "es"));
  const enCero = () => Object.fromEntries(familias.map((familia) => [familia, 0]));

  const filas = grupos
    .filter((g) => g.correoCliente !== null && g.familia === null)
    .map((g) => ({ correoCliente: g.correoCliente, nombreCliente: g.nombreCliente, porFamilia: enCero(), total: g.monto }));
  const filaDe = new Map(filas.map((fila) => [fila.correoCliente, fila]));
  for (const celda of celdas) filaDe.get(celda.correoCliente).porFamilia[celda.familia] = celda.monto;

  // De mayor a menor; los empates por nombre, para que el orden no cambie
  filas.sort((a, b) => b.total - a.total || a.nombreCliente.localeCompare(b.nombreCliente, "es"));

  const porFamilia = enCero();
  for (const g of grupos) if (g.correoCliente === null && g.familia !== null) porFamilia[g.familia] = g.monto;
  const total = grupos.find((g) => g.correoCliente === null && g.familia === null).monto;

  return { filas, totales: { familias, porFamilia, total } };
}
