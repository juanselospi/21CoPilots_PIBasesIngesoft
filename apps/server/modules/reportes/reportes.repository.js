/**
 * CAPA DE PERSISTENCIA: Repositorio de reportes.
 *
 * Todos los reportes de ventas leen de reportes.v_lineas_venta (C-34): los
 * datos guardados en cada línea al vender, sin pedidos cancelados y con los
 * montos sin impuesto. Las agrupaciones se hacen aquí, en la base.
 *
 *   ventasPorCliente()         HU-18, reporte 1
 *   matrizClientePorFamilia()  HU-22, reporte 5
 *
 * POR IMPLEMENTAR
 *   ventasPorProducto()    RF-44: reportes.v_venta_por_producto
 *   ventasPorFamilia()     RF-45: reportes.v_venta_por_producto agrupada por familia
 *   existencias()          RF-45: reportes.v_existencias
 *   pedidosPorCliente()    RF-46: reportes.v_pedidos_por_cliente
 *   registroDeMercancia()  RF-19: reportes.v_registro_mercancia
 *
 * El estado vigente de cada pedido sale de reportes.v_estado_pedido.
 */

// Los días del período son los de la tienda: "desde" empieza a la medianoche
// de Costa Rica y "hasta" incluye el día completo. Así el filtro sigue
// usando el índice por fecha del pedido (ix_pedido_fecha).
const ZONA_HORARIA_DE_LA_TIENDA = "America/Costa_Rica";
const EN_EL_PERIODO = `
      v.fecha >= ($1::date)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'
  AND v.fecha <  ($2::date + 1)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'`;

export class ReportesRepository {
  #pool;

  constructor({ pool }) {
    this.#pool = pool;
  }

  /**
   * HU-18: monto, pedidos, ticket promedio y última compra de cada cliente,
   * de mayor a menor monto. Con `top` la base devuelve solo los primeros,
   * pero los totales son siempre los de todo el período: así el total
   * coincide con el de los otros reportes de ventas.
   * @returns `{ filas, totales }`; sin ventas, `totales` es null
   */
  async ventasPorCliente({ desde, hasta, cliente = null, top = null }) {
    // Las ventanas se calculan antes del LIMIT, por eso ven a todos los clientes
    const { rows } = await this.#pool.query(
      `WITH por_cliente AS (
         SELECT v.correo_cliente,
                max(v.nombre_cliente)           AS nombre_cliente,
                count(DISTINCT v.num_carrito)   AS pedidos,
                sum(v.venta)                    AS monto,
                max(v.fecha)                    AS ultima_compra
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
            AND ($3::text IS NULL OR v.correo_cliente = $3)
          GROUP BY v.correo_cliente
       )
       SELECT c.*,
              round(c.monto / c.pedidos, 2)  AS ticket_promedio,
              count(*)       OVER ()         AS total_clientes,
              sum(c.pedidos) OVER ()         AS total_pedidos,
              sum(c.monto)   OVER ()         AS total_monto
         FROM por_cliente c
        ORDER BY c.monto DESC, c.nombre_cliente, c.correo_cliente
        LIMIT $4`,
      [desde, hasta, cliente, top]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const [{ total_clientes, total_pedidos, total_monto }] = rows;
    return {
      // El orden de los campos es el de las columnas en la pantalla
      filas: rows.map((fila) => ({
        nombreCliente: fila.nombre_cliente,
        correoCliente: fila.correo_cliente,
        cantidadDePedidos: Number(fila.pedidos),
        montoTotal: Number(fila.monto),
        ticketPromedio: Number(fila.ticket_promedio),
        ultimaCompra: fila.ultima_compra,
      })),
      totales: {
        cantidadDePedidos: Number(total_pedidos),
        montoTotal: Number(total_monto),
        ticketPromedio: Math.round((Number(total_monto) / Number(total_pedidos)) * 100) / 100,
        clientes: Number(total_clientes),
      },
    };
  }

  /**
   * HU-22: lo que compró cada cliente en cada familia, en una sola consulta.
   * Los conjuntos de agrupación dan las celdas, el total de cada cliente, el
   * de cada familia y el general; el servicio solo los acomoda.
   * @returns una fila por grupo: `{ correoCliente, nombreCliente, familia, monto }`,
   *   con `correoCliente` o `familia` en null en los totales
   */
  async matrizClientePorFamilia({ desde, hasta, cliente = null, familia = null }) {
    const { rows } = await this.#pool.query(
      `SELECT v.correo_cliente,
              max(v.nombre_cliente)   AS nombre_cliente,
              v.familia,
              sum(v.venta)            AS monto,
              GROUPING(v.correo_cliente) = 1 AS todos_los_clientes,
              GROUPING(v.familia)        = 1 AS todas_las_familias
         FROM reportes.v_lineas_venta v
        WHERE ${EN_EL_PERIODO}
          AND ($3::text IS NULL OR v.correo_cliente = $3)
          AND ($4::text IS NULL OR v.familia = $4)
        GROUP BY GROUPING SETS ((v.correo_cliente, v.familia), (v.correo_cliente), (v.familia), ())`,
      [desde, hasta, cliente, familia]
    );

    return rows
      // Sin ventas, el conjunto vacío igual devuelve una fila con la suma en null
      .filter((fila) => fila.monto !== null)
      .map((fila) => ({
        correoCliente: fila.todos_los_clientes ? null : fila.correo_cliente,
        nombreCliente: fila.todos_los_clientes ? null : fila.nombre_cliente,
        familia: fila.todas_las_familias ? null : fila.familia,
        monto: Number(fila.monto),
      }));
  }
}
