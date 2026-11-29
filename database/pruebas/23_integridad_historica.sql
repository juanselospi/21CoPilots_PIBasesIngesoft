-- Integridad histórica de las ventas (HU-27, 024 y 029, C-30 y C-34)
-- Una venta no cambia aunque después cambie su producto o su familia, y lo
-- que tiene ventas no se puede borrar físicamente.

-- Familia propia (importación 10 %, margen 30 %) y un producto que hereda
-- los dos: costo 200 × 1,10 = 220,00; precio 220 × 1,30 = 286,00.
INSERT INTO catalogo.familia (nombre, importacion, margen_ganancia)
VALUES ('Familia integridad', 10, 30);
INSERT INTO catalogo.producto (sku, nombre, categoria, item, stock)
VALUES ('PRB-INT', 'Producto integridad', 'Familia integridad', 200, 10);

-- Pedido de prueba con una línea de 2 unidades
CREATE TEMP TABLE ih_pedido AS
SELECT pg_temp.cliente_prueba() AS correo_cliente,
       (SELECT coalesce(max(num_carrito), 0) + 1 FROM pedidos.carrito
         WHERE correo_cliente = pg_temp.cliente_prueba()) AS num_carrito;

INSERT INTO pedidos.carrito (correo_cliente, num_carrito, estado_carrito, fecha_cierre)
SELECT correo_cliente, num_carrito, 'convertido', now() FROM ih_pedido;
INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                            precio_unitario, tasa_impuesto_aplicada)
SELECT correo_cliente, num_carrito, 'PRB-INT', 2, 286.00, 13 FROM ih_pedido;
INSERT INTO pedidos.pedido (correo_cliente, num_carrito, modalidad_entrega)
SELECT correo_cliente, num_carrito, 'entrega_personal' FROM ih_pedido;

-- La línea y su fila en la vista base, tal como quedaron al vender
CREATE FUNCTION pg_temp.ih_venta() RETURNS jsonb
LANGUAGE sql AS $$
    SELECT jsonb_build_object(
        'linea', (SELECT to_jsonb(a) FROM pedidos.agrega a JOIN ih_pedido USING (correo_cliente, num_carrito)),
        'vista', (SELECT to_jsonb(v) FROM reportes.v_lineas_venta v JOIN ih_pedido USING (correo_cliente, num_carrito)))
$$;

CREATE TEMP TABLE ih_original AS SELECT pg_temp.ih_venta() AS venta;

SELECT pg_temp.debe_cumplirse('La venta guarda nombre, familia, costo y márgenes del día',
    (SELECT venta -> 'vista' @> '{"nombre_producto": "Producto integridad", "familia": "Familia integridad",
                                  "costo_unitario": 220.00, "margen_aplicado": 30.00, "margen_familia": 30.00,
                                  "venta": 572.00, "costo": 440.00, "utilidad": 132.00}'
       FROM ih_original));

UPDATE catalogo.producto SET item = 350, importacion = 25, margen_ganancia = 60 WHERE sku = 'PRB-INT';

SELECT pg_temp.debe_cumplirse('Cambiar item, importación y margen del producto no cambia la venta',
    pg_temp.ih_venta() = (SELECT venta FROM ih_original));

-- Vuelve a heredar, para que los cambios de la familia sí le lleguen
UPDATE catalogo.producto SET importacion = NULL, margen_ganancia = NULL WHERE sku = 'PRB-INT';
UPDATE catalogo.familia SET importacion = 15, margen_ganancia = 45 WHERE nombre = 'Familia integridad';

SELECT pg_temp.debe_cumplirse('Cambiar importación y margen de la familia no cambia la venta',
    pg_temp.ih_venta() = (SELECT venta FROM ih_original));

UPDATE catalogo.familia SET nombre = 'Familia renombrada' WHERE nombre = 'Familia integridad';

SELECT pg_temp.debe_cumplirse('Renombrar la familia no cambia la venta: conserva el nombre viejo',
    pg_temp.ih_venta() = (SELECT venta FROM ih_original)
    AND (SELECT categoria FROM catalogo.producto WHERE sku = 'PRB-INT') = 'Familia renombrada');

UPDATE catalogo.producto SET nombre = 'Producto renombrado' WHERE sku = 'PRB-INT';

SELECT pg_temp.debe_cumplirse('Renombrar el producto no cambia la venta',
    pg_temp.ih_venta() = (SELECT venta FROM ih_original));

UPDATE catalogo.producto SET estado = 'descontinuado' WHERE sku = 'PRB-INT';

SELECT pg_temp.debe_cumplirse('Descontinuar el producto no cambia la venta',
    pg_temp.ih_venta() = (SELECT venta FROM ih_original));

UPDATE catalogo.producto SET estado = 'eliminado' WHERE sku = 'PRB-INT';

SELECT pg_temp.debe_cumplirse('Eliminar el producto (baja lógica) no cambia la venta ni la saca de la vista base',
    pg_temp.ih_venta() = (SELECT venta FROM ih_original));

SELECT pg_temp.debe_fallar('Un producto con ventas no se puede borrar físicamente',
    $$DELETE FROM catalogo.producto WHERE sku = 'PRB-INT'$$, '23503');

SELECT pg_temp.debe_fallar('Una familia con productos no se puede borrar',
    $$DELETE FROM catalogo.familia WHERE nombre = 'Familia renombrada'$$, '23503');
