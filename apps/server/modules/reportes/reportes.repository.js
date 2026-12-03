/**
 * CAPA DE PERSISTENCIA: Repositorio de reportes.
 *
 * Todos los reportes de ventas leen de reportes.v_lineas_venta (C-34): los
 * datos guardados en cada línea al vender, sin pedidos cancelados y con los
 * montos sin impuesto. Las agrupaciones se hacen aquí, en la base.
 *
 *   ventasPorCliente()         HU-18, reporte 1
 *   ventasPorFamilia()         HU-19, reporte 2 (con familia, por producto)
 *   margen()                   HU-20, reporte 3
 *   ventasPorPeriodo()         HU-21, reporte 4
 *   masVendidos()              HU-26, reporte 6
 *   sinVentas()                HU-26, reporte 6
 *   matrizClientePorFamilia()  HU-22, reporte 5
 *   pedidosPorEstado()         HU-24, reporte 8 (lee los pedidos, no las ventas)
 *   inventarioValorizado()     HU-23, reporte 7 (existencias de hoy, RF-45)
 *   productosBajoMinimo()      HU-23, reporte 7 (alertas de reposición)
 *   bitacoraDePedidos()        HU-25, reporte 10 (lee admin.bitacora)
 *
 * POR IMPLEMENTAR
 *   ventasPorProducto()    RF-44: reportes.v_venta_por_producto
 *   pedidosPorCliente()    RF-46: reportes.v_pedidos_por_cliente
 *   registroDeMercancia()  RF-19: reportes.v_registro_mercancia
 *
 * El estado vigente de cada pedido sale de reportes.v_estado_pedido.
 */

// Los días del período son los de la tienda: "desde" empieza a la medianoche
// de Costa Rica y "hasta" incluye el día completo. Así el filtro sigue
// usando el índice por fecha del pedido (ix_pedido_fecha).
const ZONA_HORARIA_DE_LA_TIENDA = "America/Costa_Rica";
const enElPeriodo = (columna) => `
      ${columna} >= ($1::date)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'
  AND ${columna} <  ($2::date + 1)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'`;
const EN_EL_PERIODO = enElPeriodo("v.fecha");

// HU-25: los cambios a un pedido que guarda la bitácora (suscriptor-de-bitacora.js)
const EVENTOS_DE_PEDIDOS_MODIFICADOS = Object.freeze(["pedido_modificado", "estado_pedido_cambiado", "pedido_cancelado"]);

// HU-26: «Top 10 por unidades y Top 10 por monto», salvo que se pida otro Top
const TOP_DE_MAS_VENDIDOS = 10;

// La unidad de date_trunc de cada agrupación del reporte 4
const UNIDAD_DE_AGRUPACION = Object.freeze({ dia: "day", semana: "week", mes: "month" });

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
   * HU-19: monto, unidades y participación de cada familia, con la familia
   * que tenía el producto al venderse. La participación se redondea a dos
   * decimales y la diferencia del redondeo va a la familia que más vendió,
   * para que la suma dé exactamente 100.
   *
   * Con `familia` la familia se abre por producto, como el margen (HU-20):
   * una fila por cada producto que se vendió de ella, con su participación
   * dentro de la familia, y en los totales la de la familia sobre todo el
   * período.
   * @returns `{ filas, totales }`; sin ventas, `totales` es null
   */
  async ventasPorFamilia({ desde, hasta, familia = null }) {
    const porFamilia = await this.#porFamilia({ desde, hasta, familia });
    if (familia === null || porFamilia.filas.length === 0) return porFamilia;
    return this.#productosDeLaFamilia({ desde, hasta, familia }, porFamilia.filas[0]);
  }

  // Una fila por familia; con `familia`, solo la suya, con la participación sobre todo el período
  async #porFamilia({ desde, hasta, familia }) {
    const { rows } = await this.#pool.query(
      `WITH por_familia AS (
         SELECT v.familia,
                sum(v.cantidad) AS unidades,
                sum(v.venta)    AS monto
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
          GROUP BY v.familia
       ),
       redondeada AS (
         SELECT f.*,
                coalesce(round(100 * f.monto / nullif(sum(f.monto) OVER (), 0), 2), 0) AS porcentaje,
                row_number() OVER (ORDER BY f.monto DESC, f.familia)                AS puesto
           FROM por_familia f
       ),
       ajustada AS (
         SELECT r.*,
                r.porcentaje + CASE WHEN r.puesto = 1 AND sum(r.monto) OVER () > 0
                                    THEN 100 - sum(r.porcentaje) OVER () ELSE 0 END AS participacion
           FROM redondeada r
       )
       SELECT familia, unidades, monto, participacion
         FROM ajustada
        WHERE $3::text IS NULL OR familia = $3
        ORDER BY puesto`,
      [desde, hasta, familia]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const filas = rows.map((fila) => ({
      familia: fila.familia,
      unidadesVendidas: Number(fila.unidades),
      montoVendido: Number(fila.monto),
      participacion: Number(fila.participacion),
    }));
    const sumar = (campo) => Math.round(filas.reduce((suma, fila) => suma + fila[campo] * 100, 0)) / 100;
    return {
      filas,
      totales: {
        unidadesVendidas: sumar("unidadesVendidas"),
        montoVendido: sumar("montoVendido"),
        participacion: sumar("participacion"),
      },
    };
  }

  /**
   * Los productos de una familia con su participación dentro de ella, con el
   * mismo redondeo que las familias: la diferencia va al que más vendió.
   * El nombre es el último con el que se vendió, como en el margen.
   * @param deLaFamilia su fila de #porFamilia, para que los totales coincidan
   */
  async #productosDeLaFamilia({ desde, hasta, familia }, deLaFamilia) {
    const { rows } = await this.#pool.query(
      `WITH por_producto AS (
         SELECT (array_agg(v.nombre_producto ORDER BY v.fecha DESC))[1] AS producto,
                v.sku,
                sum(v.cantidad) AS unidades,
                sum(v.venta)    AS monto
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
            AND v.familia = $3
          GROUP BY v.sku
       ),
       redondeada AS (
         SELECT p.*,
                coalesce(round(100 * p.monto / nullif(sum(p.monto) OVER (), 0), 2), 0) AS porcentaje,
                row_number() OVER (ORDER BY p.monto DESC, p.producto, p.sku)          AS puesto
           FROM por_producto p
       )
       SELECT producto, sku, unidades, monto,
              porcentaje + CASE WHEN puesto = 1 AND sum(monto) OVER () > 0
                                THEN 100 - sum(porcentaje) OVER () ELSE 0 END AS participacion
         FROM redondeada
        ORDER BY puesto`,
      [desde, hasta, familia]
    );

    const filas = rows.map((fila) => ({
      producto: fila.producto,
      sku: fila.sku,
      unidadesVendidas: Number(fila.unidades),
      montoVendido: Number(fila.monto),
      participacionEnLaFamilia: Number(fila.participacion),
    }));
    return {
      filas,
      totales: {
        unidadesVendidas: deLaFamilia.unidadesVendidas,
        montoVendido: deLaFamilia.montoVendido,
        participacionEnLaFamilia: Math.round(filas.reduce((suma, fila) => suma + fila.participacionEnLaFamilia * 100, 0)) / 100,
        participacionDeLaFamiliaEnElPeriodo: deLaFamilia.participacion,
      },
    };
  }

  /**
   * HU-20: venta, costo, utilidad y margen de cada familia o, al filtrar una
   * familia o un producto, de cada producto. Todo sale de la línea del
   * pedido, así un período pasado muestra el costo y el margen de entonces.
   *
   * El margen del motor de precios se suma sobre el costo (precio = costo ×
   * (1 + margen)), así que el obtenido también se calcula sobre el costo
   * para poder compararlos. El configurado se pondera por el costo de cada
   * línea, porque el de la familia pudo cambiar dentro del período; si todo
   * se vendió con el margen de la familia, los dos dan lo mismo.
   * @returns `{ filas, totales }`; sin ventas, `totales` es null
   */
  async margen({ desde, hasta, familia = null, producto = null }) {
    const porProducto = familia !== null || producto !== null;
    // Las dos agrupaciones son fijas, así que no entra nada del usuario en el SQL
    const agrupacion = porProducto
      ? { columnas: `(array_agg(v.nombre_producto ORDER BY v.fecha DESC))[1] AS producto, v.sku`, grupo: "v.sku" }
      : { columnas: "v.familia", grupo: "v.familia" };

    const { rows } = await this.#pool.query(
      `WITH grupos AS (
         SELECT ${agrupacion.columnas},
                sum(v.venta)                    AS venta,
                sum(v.costo)                    AS costo,
                sum(v.utilidad)                 AS utilidad,
                sum(v.costo * v.margen_familia) AS costo_por_margen
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
            AND ($3::text IS NULL OR v.familia = $3)
            AND ($4::text IS NULL OR v.sku = $4)
          GROUP BY ${agrupacion.grupo}
       )
       SELECT g.*,
              round(100 * g.utilidad / nullif(g.costo, 0), 2)                         AS margen_obtenido,
              round(g.costo_por_margen / nullif(g.costo, 0), 2)                       AS margen_configurado,
              sum(g.venta) OVER ()                                                    AS total_venta,
              sum(g.costo) OVER ()                                                    AS total_costo,
              sum(g.utilidad) OVER ()                                                 AS total_utilidad,
              round(100 * sum(g.utilidad) OVER () / nullif(sum(g.costo) OVER (), 0), 2) AS total_obtenido,
              round(sum(g.costo_por_margen) OVER () / nullif(sum(g.costo) OVER (), 0), 2) AS total_configurado
         FROM grupos g
        ORDER BY g.venta DESC, ${porProducto ? "g.producto" : "g.familia"}`,
      [desde, hasta, familia, producto]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const numero = (valor) => (valor === null ? null : Number(valor));
    const diferencia = (obtenido, configurado) =>
      obtenido === null || configurado === null ? null : Math.round((obtenido - configurado) * 100) / 100;
    const margenes = (obtenido, configurado) => ({
      margenObtenido: numero(obtenido),
      margenConfigurado: numero(configurado),
      diferencia: diferencia(numero(obtenido), numero(configurado)),
    });

    const [primera] = rows;
    return {
      filas: rows.map((fila) => ({
        ...(porProducto ? { producto: fila.producto, sku: fila.sku } : { familia: fila.familia }),
        venta: Number(fila.venta),
        costo: Number(fila.costo),
        utilidad: Number(fila.utilidad),
        ...margenes(fila.margen_obtenido, fila.margen_configurado),
      })),
      totales: {
        venta: Number(primera.total_venta),
        costo: Number(primera.total_costo),
        utilidad: Number(primera.total_utilidad),
        ...margenes(primera.total_obtenido, primera.total_configurado),
      },
    };
  }

  /**
   * HU-21: monto y pedidos de cada día, semana (de lunes a domingo) o mes
   * del período, con la variación respecto al anterior. Los que no tienen
   * ventas salen con 0, para que el gráfico no se salte fechas. Sin período
   * anterior, o si el anterior vendió 0, la variación queda vacía.
   * La primera semana o el primer mes pueden empezar antes de `desde`: se
   * nombran por su primer día, pero solo suman las ventas desde `desde`.
   * @returns `{ filas, totales }`; si no hay ninguna venta, sin filas
   */
  async ventasPorPeriodo({ desde, hasta, agrupacion = "dia", familia = null, canal = null }) {
    const unidad = UNIDAD_DE_AGRUPACION[agrupacion];
    const { rows } = await this.#pool.query(
      `WITH periodos AS (
         SELECT generate_series(date_trunc($3, $1::date::timestamp),
                                date_trunc($3, $2::date::timestamp),
                                ('1 ' || $3)::interval)::date AS periodo
       ),
       ventas AS (
         SELECT date_trunc($3, v.fecha AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}')::date AS periodo,
                sum(v.venta)                                   AS monto,
                count(DISTINCT (v.correo_cliente, v.num_carrito)) AS pedidos
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
            AND ($4::text IS NULL OR v.familia = $4)
            AND ($5::text IS NULL OR v.canal = $5)
          GROUP BY 1
       ),
       serie AS (
         SELECT p.periodo, coalesce(v.monto, 0) AS monto, coalesce(v.pedidos, 0) AS pedidos
           FROM periodos p
           LEFT JOIN ventas v USING (periodo)
       )
       SELECT s.periodo::text AS periodo,
              s.monto,
              s.pedidos,
              round(100 * (s.monto - lag(s.monto) OVER w) / nullif(lag(s.monto) OVER w, 0), 2) AS variacion
         FROM serie s
       WINDOW w AS (ORDER BY s.periodo)
        ORDER BY s.periodo`,
      [desde, hasta, unidad, familia, canal]
    );
    // Un período solo con ceros se trata como «sin ventas», con su mensaje
    if (rows.every((fila) => Number(fila.pedidos) === 0)) return { filas: [], totales: null };

    const filas = rows.map((fila) => ({
      periodo: fila.periodo,
      montoVendido: Number(fila.monto),
      cantidadDePedidos: Number(fila.pedidos),
      variacion: fila.variacion === null ? null : Number(fila.variacion),
    }));
    return {
      filas,
      totales: {
        montoVendido: Math.round(filas.reduce((suma, fila) => suma + fila.montoVendido * 100, 0)) / 100,
        cantidadDePedidos: filas.reduce((suma, fila) => suma + fila.cantidadDePedidos, 0),
      },
    };
  }

  /**
   * HU-26: los más vendidos del período. Salen los que están entre los
   * primeros `top` por unidades o por monto, con su lugar en cada lista,
   * ordenados por unidades. Nombre y familia son los de la última venta.
   * @returns `{ filas, totales }`; sin ventas, `totales` es null
   */
  async masVendidos({ desde, hasta, familia = null, top = null }) {
    const { rows } = await this.#pool.query(
      `WITH por_producto AS (
         SELECT v.sku,
                (array_agg(v.nombre_producto ORDER BY v.fecha DESC))[1] AS producto,
                (array_agg(v.familia ORDER BY v.fecha DESC))[1]         AS familia,
                sum(v.cantidad) AS unidades,
                sum(v.venta)    AS monto
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
            AND ($3::text IS NULL OR v.familia = $3)
          GROUP BY v.sku
       ),
       con_lugar AS (
         SELECT p.*,
                row_number() OVER (ORDER BY p.unidades DESC, p.monto DESC, p.sku) AS lugar_unidades,
                row_number() OVER (ORDER BY p.monto DESC, p.unidades DESC, p.sku) AS lugar_monto
           FROM por_producto p
       )
       SELECT * FROM con_lugar
        WHERE lugar_unidades <= $4 OR lugar_monto <= $4
        ORDER BY lugar_unidades`,
      [desde, hasta, familia, top ?? TOP_DE_MAS_VENDIDOS]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const filas = rows.map((fila) => ({
      producto: fila.producto,
      sku: fila.sku,
      familia: fila.familia,
      unidadesVendidas: Number(fila.unidades),
      montoVendido: Number(fila.monto),
      lugarPorUnidades: Number(fila.lugar_unidades),
      lugarPorMonto: Number(fila.lugar_monto),
    }));
    return {
      filas,
      totales: {
        unidadesVendidas: filas.reduce((suma, fila) => suma + fila.unidadesVendidas, 0),
        montoVendido: Math.round(filas.reduce((suma, fila) => suma + fila.montoVendido * 100, 0)) / 100,
      },
    };
  }

  /**
   * HU-26: los productos activos que no se vendieron en el período, los que
   * llevan más tiempo sin venderse primero (los que nunca se vendieron, al
   * principio). El período es la ventana de «los últimos X días»: se elige
   * con las fechas, igual que en los demás reportes.
   * @returns `{ filas, totales }`; si todos se vendieron, sin filas
   */
  async sinVentas({ desde, hasta, familia = null }) {
    const { rows } = await this.#pool.query(
      `WITH limites AS (
         SELECT ($1::date)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'     AS inicio,
                ($2::date + 1)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}' AS fin
       )
       SELECT p.sku, p.nombre AS producto, p.categoria AS familia, p.stock,
              max(v.fecha) AS ultima_venta,
              floor(extract(epoch FROM (l.fin - max(v.fecha))) / 86400) AS dias_sin_vender
         FROM catalogo.producto p
         JOIN catalogo.familia f ON f.nombre = p.categoria
        CROSS JOIN limites l
         LEFT JOIN reportes.v_lineas_venta v ON v.sku = p.sku AND v.fecha < l.fin
        WHERE p.estado = 'activo'
          AND f.activa
          AND ($3::text IS NULL OR p.categoria = $3)
        GROUP BY p.sku, p.nombre, p.categoria, p.stock, l.inicio, l.fin
       HAVING count(v.sku) FILTER (WHERE v.fecha >= l.inicio) = 0
        ORDER BY max(v.fecha) NULLS FIRST, p.nombre`,
      [desde, hasta, familia]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const filas = rows.map((fila) => ({
      producto: fila.producto,
      sku: fila.sku,
      familia: fila.familia,
      existencias: fila.stock,
      ultimaVenta: fila.ultima_venta,
      diasSinVender: fila.dias_sin_vender === null ? null : Number(fila.dias_sin_vender),
    }));
    return {
      filas,
      totales: { existencias: filas.reduce((suma, fila) => suma + fila.existencias, 0), productos: filas.length },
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

  /**
   * HU-24: los pedidos hechos en el periodo agrupados por su estado vigente, con el monto,
   * cuantos estan pagados y cuanto se tardaron en promedio en llegar a ese estado desde el anterior.
   * Cuenta tambien los cancelados, por eso sale de v_pedidos_por_cliente y no de v_lineas_venta.
   * Salen los seis estados siempre en el mismo orden, aunque alguno tenga 0 pedidos.
   * @returns `{ filas, totales }`; sin pedidos en el periodo, `filas` vacio y `totales` null
   */
  async pedidosPorEstado({ desde, hasta }) {
    const { rows } = await this.#pool.query(
      `WITH estados (estado, orden, anterior) AS (
         VALUES ('colocado', 1, NULL::text), ('procesado', 2, 'colocado'), ('en_transito', 3, 'procesado'),
                ('finalizado', 4, 'en_transito'), ('en_disputa', 5, NULL), ('cancelado', 6, NULL)
       ),
       del_periodo AS (
         SELECT v.correo_cliente, v.num_carrito, v.estado,
                v.subtotal + v.impuesto + v.costo_entrega AS total,
                coalesce((SELECT pa.estado_pago = 'aprobado'
                            FROM pagos.pago pa
                           WHERE pa.correo_cliente = v.correo_cliente AND pa.num_carrito = v.num_carrito
                           ORDER BY pa.fecha DESC
                           LIMIT 1), false) AS pagado
           FROM reportes.v_pedidos_por_cliente v
          WHERE v.fecha_pedido_realizado >= ($1::date)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'
            AND v.fecha_pedido_realizado <  ($2::date + 1)::timestamp AT TIME ZONE '${ZONA_HORARIA_DE_LA_TIENDA}'
       ),
       -- La primera vez que cada pedido llego a cada estado, una disputa puede repetirlos
       llegadas AS (
         SELECT h.correo_cliente, h.num_carrito, h.estado, min(h.fecha) AS fecha
           FROM pedidos.historial_estado h
           JOIN del_periodo p ON p.correo_cliente = h.correo_cliente AND p.num_carrito = h.num_carrito
          GROUP BY h.correo_cliente, h.num_carrito, h.estado
       ),
       tiempos AS (
         SELECT e.estado, avg(extract(epoch FROM d.fecha - o.fecha) / 3600) AS horas
           FROM estados e
           JOIN llegadas d ON d.estado = e.estado
           JOIN llegadas o ON o.correo_cliente = d.correo_cliente AND o.num_carrito = d.num_carrito AND o.estado = e.anterior
          WHERE d.fecha >= o.fecha
          GROUP BY e.estado
       ),
       por_estado AS (
         SELECT e.estado, e.orden,
                count(p.num_carrito)                          AS pedidos,
                count(p.num_carrito) FILTER (WHERE p.pagado)  AS pagados,
                coalesce(sum(p.total), 0)                     AS monto,
                round(t.horas::numeric, 1)                    AS horas
           FROM estados e
           LEFT JOIN del_periodo p ON p.estado = e.estado
           LEFT JOIN tiempos t ON t.estado = e.estado
          GROUP BY e.estado, e.orden, t.horas
       )
       SELECT pe.*,
              sum(pe.pedidos) OVER () AS total_pedidos,
              sum(pe.pagados) OVER () AS total_pagados,
              sum(pe.monto)   OVER () AS total_monto
         FROM por_estado pe
        ORDER BY pe.orden`,
      [desde, hasta]
    );
    if (rows.length === 0 || Number(rows[0].total_pedidos) === 0) return { filas: [], totales: null };

    const [{ total_pedidos, total_pagados, total_monto }] = rows;
    return {
      filas: rows.map((fila) => ({
        estado: fila.estado,
        cantidadDePedidos: Number(fila.pedidos),
        pedidosPagados: Number(fila.pagados),
        montoTotal: redondear(fila.monto),
        horasPromedioDesdeElEstadoAnterior: fila.horas === null ? null : Number(fila.horas),
      })),
      totales: {
        cantidadDePedidos: Number(total_pedidos),
        pedidosPagados: Number(total_pagados),
        montoTotal: redondear(total_monto),
      },
    };
  }

  /**
   * HU-23: el valor del inventario. Es una foto de hoy: las existencias y el
   * valor son los actuales, y el período solo llena `unidadesVendidas`, lo
   * que se vendió de cada producto en esas fechas (así se ve qué inventario
   * se mueve y cuál está quieto). Las ventas cuentan en la familia que el
   * producto tiene hoy.
   *
   * Sale de reportes.v_existencias: sin los eliminados y con los
   * descontinuados, porque su inventario también vale. El costo unitario es
   * el costo total redondeado a centavos, como el de las ventas (C-30), y el
   * valor es existencias × ese costo.
   *
   * Sin filtros, una fila por familia; con familia o producto, una por
   * producto, como el margen (HU-20) y las ventas por familia (HU-19).
   * @returns `{ filas, totales }`; sin productos, `totales` es null
   */
  async inventarioValorizado({ desde, hasta, familia = null, producto = null }) {
    const porProducto = familia !== null || producto !== null;
    // Las dos consultas finales son fijas, así que no entra nada del usuario en el SQL
    const final = porProducto
      ? `SELECT p.*,
                sum(p.stock)    OVER () AS total_existencias,
                sum(p.valor)    OVER () AS total_valor,
                sum(p.unidades) OVER () AS total_unidades
           FROM productos p
          ORDER BY p.valor DESC, p.producto, p.sku`
      : `SELECT g.*,
                sum(g.productos)   OVER () AS total_productos,
                sum(g.stock)       OVER () AS total_existencias,
                sum(g.valor)       OVER () AS total_valor,
                sum(g.unidades)    OVER () AS total_unidades,
                sum(g.bajo_minimo) OVER () AS total_bajo_minimo
           FROM (SELECT p.familia,
                        count(*)                               AS productos,
                        sum(p.stock)                           AS stock,
                        sum(p.valor)                           AS valor,
                        sum(p.unidades)                        AS unidades,
                        count(*) FILTER (WHERE p.bajo_minimo)  AS bajo_minimo
                   FROM productos p
                  GROUP BY p.familia) g
          ORDER BY g.valor DESC, g.familia`;

    const { rows } = await this.#pool.query(
      `WITH vendidas AS (
         SELECT v.sku, sum(v.cantidad) AS unidades
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
          GROUP BY v.sku
       ),
       productos AS (
         SELECT e.sku,
                e.nombre                          AS producto,
                e.categoria                       AS familia,
                p.estado,
                e.stock,
                e.existencia_minima,
                e.bajo_minimo,
                round(e.costo_total, 2)           AS costo_unitario,
                e.stock * round(e.costo_total, 2) AS valor,
                coalesce(s.unidades, 0)           AS unidades
           FROM reportes.v_existencias e
           JOIN catalogo.producto p ON p.sku = e.sku
           LEFT JOIN vendidas s ON s.sku = e.sku
          WHERE ($3::text IS NULL OR e.categoria = $3)
            AND ($4::text IS NULL OR e.sku = $4)
       )
       ${final}`,
      [desde, hasta, familia, producto]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const [primera] = rows;
    const totales = {
      existencias: Number(primera.total_existencias),
      valor: Number(primera.total_valor),
      unidadesVendidas: Number(primera.total_unidades),
    };
    if (porProducto) {
      return {
        filas: rows.map((fila) => ({
          producto: fila.producto,
          sku: fila.sku,
          estado: fila.estado,
          existencias: fila.stock,
          existenciaMinima: fila.existencia_minima,
          costoUnitario: Number(fila.costo_unitario),
          valor: Number(fila.valor),
          unidadesVendidas: Number(fila.unidades),
        })),
        totales,
      };
    }
    return {
      filas: rows.map((fila) => ({
        familia: fila.familia,
        productos: Number(fila.productos),
        existencias: Number(fila.stock),
        valor: Number(fila.valor),
        unidadesVendidas: Number(fila.unidades),
        bajoMinimo: Number(fila.bajo_minimo),
      })),
      totales: { productos: Number(primera.total_productos), ...totales, bajoMinimo: Number(primera.total_bajo_minimo) },
    };
  }

  /**
   * HU-23: los productos en su existencia mínima o por debajo (`bajo_minimo`
   * de v_existencias, que ya deja fuera los descontinuados y los de mínimo
   * 0, C-31), los que más faltan primero. `faltan` es 0 cuando el producto
   * está justo en su mínimo, que también avisa. Las unidades vendidas son
   * las del período.
   * @returns `{ filas, totales }`; si ninguno está bajo su mínimo, sin filas
   */
  async productosBajoMinimo({ desde, hasta, familia = null }) {
    const { rows } = await this.#pool.query(
      `WITH vendidas AS (
         SELECT v.sku, sum(v.cantidad) AS unidades
           FROM reportes.v_lineas_venta v
          WHERE ${EN_EL_PERIODO}
          GROUP BY v.sku
       )
       SELECT e.nombre                                   AS producto,
              e.sku,
              e.categoria                                AS familia,
              e.stock,
              e.existencia_minima,
              greatest(e.existencia_minima - e.stock, 0) AS faltan,
              coalesce(s.unidades, 0)                    AS unidades,
              count(*) OVER ()                                                         AS total_productos,
              sum(greatest(e.existencia_minima - e.stock, 0)) OVER ()                  AS total_faltan,
              sum(coalesce(s.unidades, 0)) OVER ()                                     AS total_unidades
         FROM reportes.v_existencias e
         LEFT JOIN vendidas s ON s.sku = e.sku
        WHERE e.bajo_minimo
          AND ($3::text IS NULL OR e.categoria = $3)
        ORDER BY faltan DESC, e.stock, e.nombre`,
      [desde, hasta, familia]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    const [primera] = rows;
    return {
      filas: rows.map((fila) => ({
        producto: fila.producto,
        sku: fila.sku,
        familia: fila.familia,
        existencias: fila.stock,
        existenciaMinima: fila.existencia_minima,
        faltan: Number(fila.faltan),
        unidadesVendidas: Number(fila.unidades),
      })),
      totales: {
        faltan: Number(primera.total_faltan),
        unidadesVendidas: Number(primera.total_unidades),
        productos: Number(primera.total_productos),
      },
    };
  }

  /**
   * HU-25: cada cambio que una cuenta de administrador (el propietario o un
   * empleado) le hizo a un pedido en el período, del más nuevo al más viejo:
   * líneas editadas, cambios de estado y cancelaciones, con el valor anterior
   * y el nuevo tal como quedaron en la bitácora. Los cambios que hizo el
   * cliente (confirmar que le llegó) no salen.
   *
   * Al cancelar se guardan dos registros: el cambio de estado y la
   * cancelación, que además trae lo repuesto y el crédito. Sale solo la
   * cancelación, para no contar el mismo cambio dos veces.
   * @returns `{ filas, totales }`; sin cambios, `totales` es null
   */
  async bitacoraDePedidos({ desde, hasta, usuario = null }) {
    const { rows } = await this.#pool.query(
      `SELECT b.fecha,
              regexp_replace(b.entidad_id, '^.*/', '')    AS num_carrito,
              regexp_replace(b.entidad_id, '/[^/]*$', '') AS correo_cliente,
              u.nombre                                    AS nombre_usuario,
              b.correo_usuario,
              b.evento,
              b.valor_anterior,
              b.valor_nuevo
         FROM admin.bitacora b
         JOIN admin.administrador a ON a.correo_usuario = b.correo_usuario
         JOIN usuarios.usuario u    ON u.correo = b.correo_usuario
        WHERE b.categoria = 'pedido'
          AND b.evento = ANY ($4::text[])
          AND b.entidad = 'pedido'
          AND ${enElPeriodo("b.fecha")}
          AND ($3::text IS NULL OR b.correo_usuario = $3)
          AND NOT (b.evento = 'estado_pedido_cambiado'
                   AND b.valor_nuevo ->> 'estado' = 'cancelado'
                   AND EXISTS (SELECT 1
                                 FROM admin.bitacora c
                                WHERE c.entidad = 'pedido'
                                  AND c.entidad_id = b.entidad_id
                                  AND c.evento = 'pedido_cancelado'))
        ORDER BY b.fecha DESC, b.id DESC`,
      [desde, hasta, usuario, EVENTOS_DE_PEDIDOS_MODIFICADOS]
    );
    if (rows.length === 0) return { filas: [], totales: null };

    // Las filas ya son todas las del período: los distintos se cuentan sobre ellas
    const distintos = (campo) => new Set(rows.map((fila) => fila[campo])).size;
    return {
      // El orden de los campos es el de las columnas en la pantalla
      filas: rows.map((fila) => ({
        fecha: fila.fecha,
        numeroDePedido: fila.num_carrito,
        correoDelCliente: fila.correo_cliente,
        usuario: fila.nombre_usuario,
        correoDelUsuario: fila.correo_usuario,
        cambio: fila.evento,
        valorAnterior: fila.valor_anterior,
        valorNuevo: fila.valor_nuevo,
      })),
      totales: {
        cambios: rows.length,
        pedidosModificados: new Set(rows.map((fila) => `${fila.correo_cliente}/${fila.num_carrito}`)).size,
        usuarios: distintos("correo_usuario"),
      },
    };
  }
}

const redondear = (monto) => Math.round((Number(monto) + Number.EPSILON) * 100) / 100;
