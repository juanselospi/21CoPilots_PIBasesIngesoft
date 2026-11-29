-- Datos de la venta en cada línea del pedido (024, C-30)

-- Familia de prueba: importación 10 % y margen 30 % (producto_prueba).
-- PRB-DVH hereda los dos: costo 1000 × 1,10 = 1100,00; margen 30.
-- PRB-DVP tiene importación 20 % y margen 50 % propios: costo 100 × 1,20 = 120,00.
SELECT pg_temp.producto_prueba('PRB-DVH', 10);
SELECT pg_temp.producto_prueba('PRB-DVP', 10);
SELECT pg_temp.producto_prueba('PRB-DVN', 10);
UPDATE catalogo.producto SET item = 100, importacion = 20, margen_ganancia = 50 WHERE sku = 'PRB-DVP';

-- Carrito activo del cliente de prueba
INSERT INTO pedidos.carrito (correo_cliente, num_carrito)
SELECT pg_temp.cliente_prueba(), coalesce(max(num_carrito), 0) + 1
  FROM pedidos.carrito WHERE correo_cliente = pg_temp.cliente_prueba();

CREATE TEMP TABLE dv_carrito AS
SELECT correo_cliente, num_carrito FROM pedidos.carrito
 WHERE correo_cliente = pg_temp.cliente_prueba() AND estado_carrito = 'activo';

INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                            precio_unitario, tasa_impuesto_aplicada)
SELECT correo_cliente, num_carrito, v.sku, 1, v.precio, 13
  FROM dv_carrito, (VALUES ('PRB-DVH', 1430.00), ('PRB-DVP', 180.00)) AS v(sku, precio);

SELECT pg_temp.debe_cumplirse('Una línea de un carrito sin pedido no tiene datos de venta',
    (SELECT bool_and(num_nonnulls(a.nombre_producto, a.familia, a.costo_unitario,
                                  a.margen_aplicado, a.margen_familia) = 0)
       FROM pedidos.agrega a JOIN dv_carrito c USING (correo_cliente, num_carrito)));

-- Se confirma la compra: el carrito se convierte y nace el pedido
UPDATE pedidos.carrito c SET estado_carrito = 'convertido', fecha_cierre = now()
  FROM dv_carrito d WHERE c.correo_cliente = d.correo_cliente AND c.num_carrito = d.num_carrito;
INSERT INTO pedidos.pedido (correo_cliente, num_carrito, modalidad_entrega)
SELECT correo_cliente, num_carrito, 'entrega_personal' FROM dv_carrito;

SELECT pg_temp.debe_cumplirse('Al crear el pedido, la línea que hereda guarda nombre, familia, costo y márgenes de la familia',
    (SELECT (a.nombre_producto, a.familia, a.costo_unitario, a.margen_aplicado, a.margen_familia)
            = ('Producto PRB-DVH'::varchar, 'Categoría de prueba'::varchar, 1100.00, 30.00, 30.00)
       FROM pedidos.agrega a JOIN dv_carrito c USING (correo_cliente, num_carrito)
      WHERE a.sku = 'PRB-DVH'));

SELECT pg_temp.debe_cumplirse('La línea con importación y margen propios guarda los suyos y además el margen de la familia',
    (SELECT (a.costo_unitario, a.margen_aplicado, a.margen_familia) = (120.00, 50.00, 30.00)
       FROM pedidos.agrega a JOIN dv_carrito c USING (correo_cliente, num_carrito)
      WHERE a.sku = 'PRB-DVP'));

SELECT pg_temp.debe_funcionar('Se agrega una línea a un pedido que ya existe (edición o venta manual)',
    $$INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                                  precio_unitario, tasa_impuesto_aplicada)
      SELECT correo_cliente, num_carrito, 'PRB-DVN', 2, 1430.00, 13 FROM dv_carrito$$);

SELECT pg_temp.debe_cumplirse('La línea agregada al pedido se llena sola',
    (SELECT a.costo_unitario = 1100.00 AND a.margen_familia = 30.00
       FROM pedidos.agrega a JOIN dv_carrito c USING (correo_cliente, num_carrito)
      WHERE a.sku = 'PRB-DVN'));

-- Cambia el margen de la familia; guardarLinea vuelve a guardar la línea
UPDATE catalogo.familia SET margen_ganancia = 45 WHERE nombre = 'Categoría de prueba';

SELECT pg_temp.debe_funcionar('Editar la cantidad y el precio de la línea con ON CONFLICT (guardarLinea) se acepta',
    $$INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                                  precio_unitario, tasa_impuesto_aplicada)
      SELECT correo_cliente, num_carrito, 'PRB-DVH', 3, 1595.00, 13 FROM dv_carrito
      ON CONFLICT (correo_cliente, num_carrito, sku) DO UPDATE SET
             cantidad_solicitada    = EXCLUDED.cantidad_solicitada,
             precio_unitario        = EXCLUDED.precio_unitario,
             tasa_impuesto_aplicada = EXCLUDED.tasa_impuesto_aplicada$$);

SELECT pg_temp.debe_cumplirse('La edición no pisa los datos de venta guardados',
    (SELECT a.cantidad_solicitada = 3 AND a.margen_aplicado = 30.00 AND a.margen_familia = 30.00
       FROM pedidos.agrega a JOIN dv_carrito c USING (correo_cliente, num_carrito)
      WHERE a.sku = 'PRB-DVH'));

SELECT pg_temp.debe_fallar('Los datos de venta guardados no se pueden cambiar',
    $$UPDATE pedidos.agrega a SET costo_unitario = 1
        FROM dv_carrito c
       WHERE a.correo_cliente = c.correo_cliente AND a.num_carrito = c.num_carrito
         AND a.sku = 'PRB-DVH'$$, '23514');

SELECT pg_temp.debe_fallar('Tampoco se pueden borrar',
    $$UPDATE pedidos.agrega a
         SET nombre_producto = NULL, familia = NULL, costo_unitario = NULL,
             margen_aplicado = NULL, margen_familia = NULL
        FROM dv_carrito c
       WHERE a.correo_cliente = c.correo_cliente AND a.num_carrito = c.num_carrito
         AND a.sku = 'PRB-DVH'$$, '23514');

SELECT pg_temp.debe_funcionar('Cambiar el SKU del producto se propaga a la línea (ON UPDATE CASCADE)',
    $$UPDATE catalogo.producto SET sku = 'PRB-DVX' WHERE sku = 'PRB-DVN'$$);

-- Otro carrito activo, sin pedido
INSERT INTO pedidos.carrito (correo_cliente, num_carrito)
SELECT correo_cliente, num_carrito + 1 FROM dv_carrito;

SELECT pg_temp.debe_fallar('Una línea con solo algunos datos de venta se rechaza',
    $$INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                                  precio_unitario, tasa_impuesto_aplicada, nombre_producto)
      SELECT correo_cliente, num_carrito + 1, 'PRB-DVH', 1, 1430.00, 13, 'Producto PRB-DVH' FROM dv_carrito$$,
    '23514');

SELECT pg_temp.debe_fallar('Un costo unitario negativo se rechaza',
    $$INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                                  precio_unitario, tasa_impuesto_aplicada, nombre_producto,
                                  familia, costo_unitario, margen_aplicado, margen_familia)
      SELECT correo_cliente, num_carrito + 1, 'PRB-DVH', 1, 1430.00, 13, 'Producto PRB-DVH',
             'Categoría de prueba', -1, 30, 30 FROM dv_carrito$$,
    '23514');

CREATE TEMP TABLE dv_ayudante AS SELECT pg_temp.pedido_prueba() AS num_carrito;

SELECT pg_temp.debe_cumplirse('El pedido de los ayudantes (pedido_prueba) también queda con sus datos de venta',
    (SELECT a.nombre_producto IS NOT NULL
       FROM pedidos.agrega a JOIN dv_ayudante d USING (num_carrito)
      WHERE a.correo_cliente = pg_temp.cliente_prueba()));
