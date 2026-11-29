-- =====================================================================
-- 024 — integridad histórica: los datos de la venta en cada línea
-- Historia/tarea: HU-27 (SCRUM-178)
-- Justificación: modelo-datos.md § 4, C-30
-- =====================================================================

-- La línea del pedido ya guardaba el precio y la tasa (C-07). Ahora guarda
-- también el nombre del producto, el nombre de la familia, el costo total y
-- los dos márgenes de ese día, para que los reportes no cambien si después
-- se modifica, renombra, descontinúa o elimina el producto o su familia.
--   costo_unitario   item × (1 + importación propia o heredada), redondeado
--   margen_aplicado  el que usó el motor de precios, propio o heredado
--   margen_familia   el configurado en la familia; el reporte 3 lo compara
--                    con el obtenido, y con un margen propio el aplicado
--                    daría una diferencia falsa
-- La familia va como texto y sin llave foránea: si se renombra, las ventas
-- viejas quedan con el nombre que tenía al vender.
-- Las cinco quedan vacías en un carrito sin pedido.
ALTER TABLE pedidos.agrega
    ADD COLUMN nombre_producto  VARCHAR(200),
    ADD COLUMN familia          VARCHAR(100),
    ADD COLUMN costo_unitario   NUMERIC(12,2),
    ADD COLUMN margen_aplicado  NUMERIC(6,2),
    ADD COLUMN margen_familia   NUMERIC(6,2);

-- Las líneas que ya están en un pedido. No se sabe cuánto costaba el
-- producto ese día, así que se toma el costo del último ingreso de
-- inventario hasta la fecha del pedido (RF-14), o el item actual si no hay
-- ninguno, con la importación y los márgenes de hoy. Limitación: en estas
-- líneas el costo y el margen son aproximados (C-30).
UPDATE pedidos.agrega a
   SET nombre_producto = p.nombre,
       familia         = f.nombre,
       costo_unitario  = round(
           coalesce((SELECT pa.costo_unitario
                       FROM inventario.producto_administra pa
                      WHERE pa.sku = a.sku
                        AND pa.tipo = 'ingreso'
                        AND pa.costo_unitario IS NOT NULL
                        AND pa.fecha <= pe.fecha_pedido_realizado
                      ORDER BY pa.fecha DESC
                      LIMIT 1),
                    p.item)
           * (1 + coalesce(p.importacion, f.importacion) / 100), 2),
       margen_aplicado = coalesce(p.margen_ganancia, f.margen_ganancia),
       margen_familia  = f.margen_ganancia
  FROM pedidos.pedido pe,
       catalogo.producto p,
       catalogo.familia f
 WHERE pe.correo_cliente = a.correo_cliente
   AND pe.num_carrito    = a.num_carrito
   AND p.sku             = a.sku
   AND f.nombre          = p.categoria;

ALTER TABLE pedidos.agrega
    -- Todas llenas (línea de un pedido) o todas vacías (línea de carrito)
    ADD CONSTRAINT ck_agrega_datos_venta
        CHECK (num_nonnulls(nombre_producto, familia, costo_unitario,
                            margen_aplicado, margen_familia) IN (0, 5)),
    ADD CONSTRAINT ck_agrega_costo_unitario
        CHECK (costo_unitario >= 0);

-- Los datos de venta de un producto en este momento. La usan los dos
-- triggers, así la fórmula está en un solo lugar y es la del motor de
-- precios: costo total = item × (1 + importación / 100).
CREATE FUNCTION pedidos.datos_de_venta(p_sku VARCHAR)
RETURNS TABLE (nombre_producto  VARCHAR(200),
               familia          VARCHAR(100),
               costo_unitario   NUMERIC(12,2),
               margen_aplicado  NUMERIC(6,2),
               margen_familia   NUMERIC(6,2))
LANGUAGE sql STABLE AS $$
    SELECT p.nombre,
           f.nombre,
           round(p.item * (1 + coalesce(p.importacion, f.importacion) / 100), 2),
           coalesce(p.margen_ganancia, f.margen_ganancia),
           f.margen_ganancia
      FROM catalogo.producto p
      JOIN catalogo.familia  f ON f.nombre = p.categoria
     WHERE p.sku = p_sku
$$;

-- Compra en línea y venta manual: el servidor congela el precio de cada
-- línea y después crea el pedido (pedidos.service.js), así que al nacer el
-- pedido se llenan las líneas de su carrito.
CREATE FUNCTION pedidos.llenar_datos_de_venta_del_pedido() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE pedidos.agrega a
       SET (nombre_producto, familia, costo_unitario, margen_aplicado, margen_familia) =
           (SELECT d.nombre_producto, d.familia, d.costo_unitario, d.margen_aplicado, d.margen_familia
              FROM pedidos.datos_de_venta(a.sku) d)
     WHERE a.correo_cliente  = NEW.correo_cliente
       AND a.num_carrito     = NEW.num_carrito
       AND a.nombre_producto IS NULL;
    RETURN NULL;
END;
$$;

CREATE TRIGGER tg_pedido_datos_de_venta
    AFTER INSERT ON pedidos.pedido
    FOR EACH ROW EXECUTE FUNCTION pedidos.llenar_datos_de_venta_del_pedido();

-- Edición de un pedido: una línea nueva en un carrito que ya tiene pedido
-- se llena al insertarse. guardarLinea usa ON CONFLICT DO UPDATE sin listar
-- estas columnas, así que en una línea que ya existía no las pisa.
-- Si quien inserta ya trae los datos, se respetan (el CHECK los valida).
CREATE FUNCTION pedidos.llenar_datos_de_venta_de_linea() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF num_nonnulls(NEW.nombre_producto, NEW.familia, NEW.costo_unitario,
                    NEW.margen_aplicado, NEW.margen_familia) = 0
       AND EXISTS (SELECT 1 FROM pedidos.pedido pe
                    WHERE pe.correo_cliente = NEW.correo_cliente
                      AND pe.num_carrito    = NEW.num_carrito) THEN
        SELECT d.nombre_producto, d.familia, d.costo_unitario, d.margen_aplicado, d.margen_familia
          INTO NEW.nombre_producto, NEW.familia, NEW.costo_unitario, NEW.margen_aplicado, NEW.margen_familia
          FROM pedidos.datos_de_venta(NEW.sku) d;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER tg_agrega_datos_de_venta
    BEFORE INSERT ON pedidos.agrega
    FOR EACH ROW EXECUTE FUNCTION pedidos.llenar_datos_de_venta_de_linea();

-- Una vez guardados, los datos de la venta no cambian. La cantidad y el
-- precio sí (edición del pedido), y también el SKU por ON UPDATE CASCADE.
CREATE FUNCTION pedidos.fijar_datos_de_venta() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.nombre_producto IS NOT NULL
       AND (NEW.nombre_producto, NEW.familia, NEW.costo_unitario, NEW.margen_aplicado, NEW.margen_familia)
           IS DISTINCT FROM
           (OLD.nombre_producto, OLD.familia, OLD.costo_unitario, OLD.margen_aplicado, OLD.margen_familia) THEN
        RAISE EXCEPTION 'Los datos de la venta de una línea no se pueden cambiar'
            USING ERRCODE    = 'check_violation',
                  CONSTRAINT = 'ck_agrega_datos_venta_fijos',
                  TABLE      = 'agrega',
                  SCHEMA     = 'pedidos';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER tg_agrega_datos_venta_fijos
    BEFORE UPDATE ON pedidos.agrega
    FOR EACH ROW EXECUTE FUNCTION pedidos.fijar_datos_de_venta();
