-- Vista base de las líneas de venta (029, C-34)

-- Tres pedidos del cliente de prueba, cada uno con una línea de PRB-AYU:
-- item 1000 e importación 10 % de la familia de prueba, así que el costo es
-- 1100,00, y el precio de los ayudantes es 1500,00.
CREATE TEMP TABLE lv_pedido AS
SELECT v.caso, pg_temp.pedido_prueba() AS num_carrito
  FROM (VALUES (1, 'vigente'), (2, 'cancelado'), (3, 'en_disputa')) AS v(orden, caso)
 ORDER BY v.orden;

INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado)
SELECT pg_temp.cliente_prueba(), num_carrito, 'colocado' FROM lv_pedido;
INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado)
SELECT pg_temp.cliente_prueba(), num_carrito, caso FROM lv_pedido WHERE caso <> 'vigente';

-- La cantidad sí se puede editar después de la venta
UPDATE pedidos.agrega a SET cantidad_solicitada = 3
  FROM lv_pedido p
 WHERE a.correo_cliente = pg_temp.cliente_prueba() AND a.num_carrito = p.num_carrito AND p.caso = 'vigente';

CREATE TEMP TABLE lv_fila AS
SELECT p.caso, v.*
  FROM reportes.v_lineas_venta v
  JOIN lv_pedido p USING (num_carrito)
 WHERE v.correo_cliente = pg_temp.cliente_prueba();

SELECT pg_temp.debe_cumplirse('La vista excluye los pedidos cancelados',
    NOT EXISTS (SELECT 1 FROM lv_fila WHERE caso = 'cancelado'));

SELECT pg_temp.debe_cumplirse('La vista incluye los pedidos en disputa',
    (SELECT estado FROM lv_fila WHERE caso = 'en_disputa') = 'en_disputa');

SELECT pg_temp.debe_cumplirse('Venta, costo y utilidad sin impuesto dan lo esperado (3 × 1500, 3 × 1100 y la diferencia)',
    (SELECT (venta, costo, utilidad) = (4500.00, 3300.00, 1200.00) FROM lv_fila WHERE caso = 'vigente'));

SELECT pg_temp.debe_cumplirse('La fila trae el cliente, el canal y los datos guardados en la línea',
    (SELECT nombre_cliente = 'Cliente de prueba' AND canal = 'web'
            AND nombre_producto = 'Producto PRB-AYU' AND familia = 'Categoría de prueba'
            AND margen_aplicado = 30.00 AND margen_familia = 30.00 AND tasa_impuesto = 13.00
       FROM lv_fila WHERE caso = 'vigente'));

-- v_venta_por_producto lee de la vista base: el nombre y la categoría son
-- los de la venta, no los del producto de hoy
UPDATE catalogo.producto SET nombre = 'Nombre nuevo' WHERE sku = 'PRB-AYU';

SELECT pg_temp.debe_cumplirse('v_venta_por_producto conserva el nombre del producto el día de la venta',
    (SELECT bool_and(producto = 'Producto PRB-AYU' AND categoria = 'Categoría de prueba')
       FROM reportes.v_venta_por_producto
      WHERE correo_cliente = pg_temp.cliente_prueba()));

SELECT pg_temp.debe_cumplirse('v_venta_por_producto suma lo mismo que la vista base',
    (SELECT sum(monto) FROM reportes.v_venta_por_producto WHERE correo_cliente = pg_temp.cliente_prueba())
    = (SELECT sum(venta) FROM reportes.v_lineas_venta WHERE correo_cliente = pg_temp.cliente_prueba()));
