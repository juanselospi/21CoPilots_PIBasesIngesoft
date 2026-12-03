-- =====================================================================
-- Vistas de los reportes y funciones de integridad de DC Hobbies
-- GENERADO AUTOMÁTICAMENTE con `npm run db:dump:reportes`. No lo edite a
-- mano: los cambios se hacen con migraciones en database/migraciones/.
-- Requiere las tablas de schema.sql. Se puede volver a ejecutar.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Funciones (11)
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION admin.categoria_de_evento(p_evento character varying)
 RETURNS character varying
 LANGUAGE sql
 IMMUTABLE
AS $function$
    SELECT CASE
        WHEN p_evento LIKE 'inicio_sesion%'
          OR p_evento LIKE 'cierre_sesion%'
          OR p_evento LIKE 'cambio_contrasena%'
          OR p_evento LIKE 'recuperacion%'    THEN 'sesion'
        WHEN p_evento LIKE 'pago%'            THEN 'pago'
        WHEN p_evento LIKE 'pedido%'
          OR p_evento LIKE 'estado_pedido%'   THEN 'pedido'
        WHEN p_evento LIKE 'movimiento%'
          OR p_evento LIKE 'existencias%'     THEN 'inventario'
        WHEN p_evento LIKE 'parametro%'
          OR p_evento LIKE 'producto%'
          OR p_evento LIKE 'estado_producto%'
          OR p_evento LIKE 'familia%'         THEN 'catalogo'
        WHEN p_evento LIKE 'empleado%'
          OR p_evento LIKE 'estado_empleado%'
          OR p_evento LIKE 'auditor%'         THEN 'cuenta'
        WHEN p_evento LIKE 'acceso_denegado%'
          OR p_evento LIKE 'reporte%'         THEN 'seguridad'
        ELSE 'otro'
    END
$function$;

CREATE OR REPLACE FUNCTION admin.fijar_categoria_de_bitacora()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.categoria IS NULL THEN
        NEW.categoria := admin.categoria_de_evento(NEW.evento);
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION admin.verificar_auditor_disjunto()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_choca boolean;
BEGIN
    IF TG_TABLE_NAME = 'auditor' THEN
        v_choca := EXISTS (SELECT 1 FROM admin.administrador WHERE correo_usuario = NEW.correo_usuario)
                OR EXISTS (SELECT 1 FROM clientes.cliente   WHERE correo_usuario = NEW.correo_usuario);
    ELSE
        v_choca := EXISTS (SELECT 1 FROM admin.auditor WHERE correo_usuario = NEW.correo_usuario);
    END IF;

    IF v_choca THEN
        RAISE EXCEPTION 'El usuario % no puede ser auditor y también administrador o cliente', NEW.correo_usuario
            USING ERRCODE    = 'check_violation',
                  CONSTRAINT = 'ck_auditor_disjunto',
                  TABLE      = TG_TABLE_NAME,
                  SCHEMA     = TG_TABLE_SCHEMA;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION pagos.rechazar_cambio_de_pago_cerrado()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF OLD.estado_pago <> 'pendiente' AND NEW.estado_pago IS DISTINCT FROM OLD.estado_pago THEN
        RAISE EXCEPTION 'El pago % ya está % y no puede pasar a %',
            OLD.num_referencia, OLD.estado_pago, NEW.estado_pago
            USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_pago_estado_cerrado';
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION pagos.verificar_saldo_credito()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_saldo NUMERIC(12,2);
BEGIN
    IF NEW.metodo_pago <> 'credito' OR NEW.estado_pago = 'rechazado' THEN
        RETURN NEW;
    END IF;

    PERFORM 1 FROM clientes.cliente
    WHERE correo_usuario = NEW.correo_cliente FOR UPDATE;

    SELECT coalesce((SELECT sum(monto) FROM clientes.credito
                     WHERE correo_cliente = NEW.correo_cliente), 0)
         - coalesce((SELECT sum(monto) FROM pagos.pago
                     WHERE correo_cliente = NEW.correo_cliente
                       AND metodo_pago = 'credito'
                       AND estado_pago <> 'rechazado'
                       -- al editar un pago, no se cuenta su valor anterior
                       AND (TG_OP = 'INSERT' OR num_referencia <> OLD.num_referencia)), 0)
    INTO v_saldo;

    IF NEW.monto > v_saldo THEN
        RAISE EXCEPTION 'El cliente % tiene % de saldo a favor y el pago es de %',
            NEW.correo_cliente, v_saldo, NEW.monto
            USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_pago_saldo_credito';
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION pedidos.datos_de_venta(p_sku character varying)
 RETURNS TABLE(nombre_producto character varying, familia character varying, costo_unitario numeric, margen_aplicado numeric, margen_familia numeric)
 LANGUAGE sql
 STABLE
AS $function$
    SELECT p.nombre,
           f.nombre,
           round(p.item * (1 + coalesce(p.importacion, f.importacion) / 100), 2),
           coalesce(p.margen_ganancia, f.margen_ganancia),
           f.margen_ganancia
      FROM catalogo.producto p
      JOIN catalogo.familia  f ON f.nombre = p.categoria
     WHERE p.sku = p_sku
$function$;

CREATE OR REPLACE FUNCTION pedidos.fijar_datos_de_venta()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION pedidos.llenar_datos_de_venta_de_linea()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION pedidos.llenar_datos_de_venta_del_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.fijar_fecha_actualizacion()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.fecha_actualizacion := now();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.rechazar_modificacion()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP = 'UPDATE' AND pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION 'La tabla %.% es de solo inserción: no admite %',
        TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'restrict_violation';
END;
$function$;

-- ---------------------------------------------------------------------
-- 2. Vistas del esquema reportes (7), en orden de dependencia
-- ---------------------------------------------------------------------

CREATE OR REPLACE VIEW reportes.v_estado_pedido AS
SELECT DISTINCT ON (correo_cliente, num_carrito) correo_cliente,
    num_carrito,
    estado,
    fecha AS fecha_estado
   FROM pedidos.historial_estado h
  ORDER BY correo_cliente, num_carrito, fecha DESC;

CREATE OR REPLACE VIEW reportes.v_existencias AS
SELECT p.sku,
    p.nombre,
    p.categoria,
    p.stock,
    p.item,
    COALESCE(p.importacion, f.importacion) AS importacion,
    p.item * (1::numeric + COALESCE(p.importacion, f.importacion) / 100::numeric) AS costo_total,
    COALESCE(p.margen_ganancia, f.margen_ganancia) AS margen_ganancia,
    p.importacion IS NULL AS importacion_heredada,
    p.margen_ganancia IS NULL AS margen_heredado,
    p.tasa_impuesto,
    p.contrapedido,
    p.existencia_minima,
    p.estado::text = 'activo'::text AND p.existencia_minima > 0 AND p.stock <= p.existencia_minima AS bajo_minimo
   FROM catalogo.producto p
     JOIN catalogo.familia f ON f.nombre::text = p.categoria::text
  WHERE p.estado::text <> 'eliminado'::text;

CREATE OR REPLACE VIEW reportes.v_registro_mercancia AS
SELECT pa.sku,
    p.nombre,
    pa.fecha,
    pa.cantidad,
    pa.correo_administrador,
    pa.tipo,
    pa.costo_unitario,
    pa.motivo
   FROM inventario.producto_administra pa
     JOIN catalogo.producto p ON p.sku::text = pa.sku::text;

CREATE OR REPLACE VIEW reportes.v_saldo_credito AS
SELECT c.correo_cliente,
    c.otorgado,
    COALESCE(u.usado, 0::numeric) AS usado,
    c.otorgado - COALESCE(u.usado, 0::numeric) AS saldo
   FROM ( SELECT credito.correo_cliente,
            sum(credito.monto) AS otorgado
           FROM clientes.credito
          GROUP BY credito.correo_cliente) c
     LEFT JOIN ( SELECT pago.correo_cliente,
            sum(pago.monto) AS usado
           FROM pagos.pago
          WHERE pago.metodo_pago::text = 'credito'::text AND pago.estado_pago::text <> 'rechazado'::text
          GROUP BY pago.correo_cliente) u ON u.correo_cliente::text = c.correo_cliente::text;

CREATE OR REPLACE VIEW reportes.v_lineas_venta AS
SELECT pe.correo_cliente,
    u.nombre AS nombre_cliente,
    pe.num_carrito,
    pe.canal,
    pe.fecha_pedido_realizado AS fecha,
    ep.estado,
    a.sku,
    a.nombre_producto,
    a.familia,
    a.cantidad_solicitada AS cantidad,
    a.precio_unitario,
    a.costo_unitario,
    a.margen_aplicado,
    a.margen_familia,
    a.tasa_impuesto_aplicada AS tasa_impuesto,
    round(a.cantidad_solicitada::numeric * a.precio_unitario, 2) AS venta,
    round(a.cantidad_solicitada::numeric * a.costo_unitario, 2) AS costo,
    round(a.cantidad_solicitada::numeric * a.precio_unitario, 2) - round(a.cantidad_solicitada::numeric * a.costo_unitario, 2) AS utilidad
   FROM pedidos.pedido pe
     JOIN pedidos.agrega a ON a.correo_cliente::text = pe.correo_cliente::text AND a.num_carrito = pe.num_carrito
     JOIN usuarios.usuario u ON u.correo::text = pe.correo_cliente::text
     LEFT JOIN reportes.v_estado_pedido ep ON ep.correo_cliente::text = pe.correo_cliente::text AND ep.num_carrito = pe.num_carrito
  WHERE ep.estado::text IS DISTINCT FROM 'cancelado'::text;

CREATE OR REPLACE VIEW reportes.v_pedidos_por_cliente AS
SELECT pe.correo_cliente,
    u.nombre AS cliente,
    cl.cedula,
    pe.num_carrito,
    pe.fecha_pedido_realizado,
    pe.fecha_entrega,
    pe.modalidad_entrega,
    pe.codigo_oferta,
    lineas.subtotal,
    lineas.impuesto,
    pe.costo_entrega,
    ep.estado
   FROM pedidos.pedido pe
     JOIN clientes.cliente cl ON cl.correo_usuario::text = pe.correo_cliente::text
     JOIN usuarios.usuario u ON u.correo::text = pe.correo_cliente::text
     JOIN LATERAL ( SELECT COALESCE(sum(a.cantidad_solicitada::numeric * a.precio_unitario), 0::numeric) AS subtotal,
            COALESCE(sum(a.cantidad_solicitada::numeric * a.precio_unitario * a.tasa_impuesto_aplicada / 100::numeric), 0::numeric) AS impuesto
           FROM pedidos.agrega a
          WHERE a.correo_cliente::text = pe.correo_cliente::text AND a.num_carrito = pe.num_carrito) lineas ON true
     LEFT JOIN reportes.v_estado_pedido ep ON ep.correo_cliente::text = pe.correo_cliente::text AND ep.num_carrito = pe.num_carrito;

CREATE OR REPLACE VIEW reportes.v_venta_por_producto AS
SELECT correo_cliente,
    num_carrito,
    fecha AS fecha_pedido_realizado,
    sku,
    nombre_producto AS producto,
    familia AS categoria,
    cantidad,
    precio_unitario,
    tasa_impuesto AS tasa_impuesto_aplicada,
    venta AS monto
   FROM reportes.v_lineas_venta;

-- ---------------------------------------------------------------------
-- 3. Triggers que usan las funciones (14)
-- ---------------------------------------------------------------------

CREATE OR REPLACE TRIGGER tg_administrador_disjunto_de_auditor BEFORE INSERT OR UPDATE OF correo_usuario ON admin.administrador FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();

CREATE OR REPLACE TRIGGER tg_auditor_disjunto BEFORE INSERT OR UPDATE OF correo_usuario ON admin.auditor FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();

CREATE OR REPLACE TRIGGER tg_bitacora_categoria BEFORE INSERT ON admin.bitacora FOR EACH ROW EXECUTE FUNCTION admin.fijar_categoria_de_bitacora();

CREATE OR REPLACE TRIGGER tg_bitacora_solo_insercion BEFORE DELETE OR UPDATE ON admin.bitacora FOR EACH ROW EXECUTE FUNCTION rechazar_modificacion();

CREATE OR REPLACE TRIGGER tg_cliente_disjunto_de_auditor BEFORE INSERT OR UPDATE OF correo_usuario ON clientes.cliente FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();

CREATE OR REPLACE TRIGGER tg_credito_solo_insercion BEFORE DELETE OR UPDATE ON clientes.credito FOR EACH ROW EXECUTE FUNCTION rechazar_modificacion();

CREATE OR REPLACE TRIGGER tg_producto_administra_solo_insercion BEFORE DELETE OR UPDATE ON inventario.producto_administra FOR EACH ROW EXECUTE FUNCTION rechazar_modificacion();

CREATE OR REPLACE TRIGGER tg_pago_estado_cerrado BEFORE UPDATE OF estado_pago ON pagos.pago FOR EACH ROW EXECUTE FUNCTION pagos.rechazar_cambio_de_pago_cerrado();

CREATE OR REPLACE TRIGGER tg_pago_saldo_credito BEFORE INSERT OR UPDATE OF monto, metodo_pago, estado_pago, correo_cliente ON pagos.pago FOR EACH ROW EXECUTE FUNCTION pagos.verificar_saldo_credito();

CREATE OR REPLACE TRIGGER tg_agrega_datos_de_venta BEFORE INSERT ON pedidos.agrega FOR EACH ROW EXECUTE FUNCTION pedidos.llenar_datos_de_venta_de_linea();

CREATE OR REPLACE TRIGGER tg_agrega_datos_venta_fijos BEFORE UPDATE ON pedidos.agrega FOR EACH ROW EXECUTE FUNCTION pedidos.fijar_datos_de_venta();

CREATE OR REPLACE TRIGGER tg_carrito_fecha_actualizacion BEFORE UPDATE ON pedidos.carrito FOR EACH ROW EXECUTE FUNCTION fijar_fecha_actualizacion();

CREATE OR REPLACE TRIGGER tg_historial_solo_insercion BEFORE DELETE OR UPDATE ON pedidos.historial_estado FOR EACH ROW EXECUTE FUNCTION rechazar_modificacion();

CREATE OR REPLACE TRIGGER tg_pedido_datos_de_venta AFTER INSERT ON pedidos.pedido FOR EACH ROW EXECUTE FUNCTION pedidos.llenar_datos_de_venta_del_pedido();
