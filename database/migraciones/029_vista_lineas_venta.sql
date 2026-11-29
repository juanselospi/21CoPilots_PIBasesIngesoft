-- =====================================================================
-- 029 — vista base de las líneas de venta
-- Historia/tarea: SCRUM-174 (HU-18 a HU-22, HU-27)
-- Justificación: modelo-datos.md § 4, C-34
-- =====================================================================

-- Una fila por línea vendida: las líneas de los pedidos cuyo estado vigente
-- no es «cancelado» (sí incluye «en disputa»), de todos los canales. Todos
-- los reportes de ventas leen de aquí, así que suman lo mismo.
--
-- Todo sale de la línea guardada (C-30), nunca de catalogo.producto ni de
-- catalogo.familia: si después cambia el producto o su familia, las ventas
-- pasadas no cambian. Los montos van sin impuesto.
CREATE VIEW reportes.v_lineas_venta AS
SELECT pe.correo_cliente,
       u.nombre                                          AS nombre_cliente,
       pe.num_carrito,
       pe.canal,
       pe.fecha_pedido_realizado                         AS fecha,
       ep.estado,
       a.sku,
       a.nombre_producto,
       a.familia,
       a.cantidad_solicitada                             AS cantidad,
       a.precio_unitario,
       a.costo_unitario,
       a.margen_aplicado,
       a.margen_familia,
       a.tasa_impuesto_aplicada                          AS tasa_impuesto,
       round(a.cantidad_solicitada * a.precio_unitario, 2) AS venta,
       round(a.cantidad_solicitada * a.costo_unitario, 2)  AS costo,
       round(a.cantidad_solicitada * a.precio_unitario, 2)
         - round(a.cantidad_solicitada * a.costo_unitario, 2) AS utilidad
  FROM pedidos.pedido   pe
  JOIN pedidos.agrega   a  ON a.correo_cliente = pe.correo_cliente
                          AND a.num_carrito    = pe.num_carrito
  JOIN usuarios.usuario u  ON u.correo         = pe.correo_cliente
  LEFT JOIN reportes.v_estado_pedido ep
                           ON ep.correo_cliente = pe.correo_cliente
                          AND ep.num_carrito    = pe.num_carrito
 WHERE ep.estado IS DISTINCT FROM 'cancelado';

-- v_venta_por_producto (009) tomaba el nombre y la categoría del producto
-- actual: un producto renombrado o cambiado de familia cambiaba las ventas
-- pasadas. Ahora lee de la vista base, con las mismas columnas y tipos.
CREATE OR REPLACE VIEW reportes.v_venta_por_producto AS
SELECT correo_cliente,
       num_carrito,
       fecha           AS fecha_pedido_realizado,
       sku,
       nombre_producto AS producto,
       familia         AS categoria,
       cantidad,
       precio_unitario,
       tasa_impuesto   AS tasa_impuesto_aplicada,
       venta           AS monto
  FROM reportes.v_lineas_venta;
