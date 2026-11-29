-- =====================================================================
-- 026 — bitácora de auditoría: llave propia, intentos sin cuenta y categoría
-- Historia/tarea: HU-28 (SCRUM-193)
-- Justificación: modelo-datos.md § 4, C-32 (cambia C-20)
-- =====================================================================

-- Los logs de auditoría también registran los intentos con un correo que no
-- existe (por ejemplo, un inicio de sesión fallido), y eventos sin usuario,
-- como un pago que aprueba la pasarela. Con correo_usuario obligatorio y en
-- la llave eso no cabía, así que la bitácora pasa a tener su propia llave.
--   correo_usuario    sigue siendo llave foránea a usuarios.usuario, ahora opcional
--   correo_intentado  lo que se escribió en un intento con un correo sin cuenta
--   ip                desde dónde vino la petición, opcional
--   categoria         para filtrar; la deduce la base si el servidor no la manda
-- Nunca se guardan contraseñas, enlaces de recuperación ni comprobantes
-- completos en valor_anterior o valor_nuevo. Sigue siendo de solo inserción.
ALTER TABLE admin.bitacora
    -- Las filas que ya existen reciben su id al agregar la columna
    ADD COLUMN id BIGINT GENERATED ALWAYS AS IDENTITY,
    DROP CONSTRAINT bitacora_pkey,
    ADD PRIMARY KEY (id),
    ALTER COLUMN correo_usuario DROP NOT NULL,
    ADD COLUMN correo_intentado VARCHAR(255),
    ADD COLUMN ip INET,
    ADD COLUMN categoria VARCHAR(20),
    ADD CONSTRAINT ck_bitacora_correo_intentado
        CHECK (correo_intentado IS NULL OR btrim(correo_intentado) <> ''),
    -- Si el correo existe va en correo_usuario; si no, en correo_intentado
    ADD CONSTRAINT ck_bitacora_un_correo
        CHECK (correo_usuario IS NULL OR correo_intentado IS NULL),
    ADD CONSTRAINT ck_bitacora_categoria
        CHECK (categoria IN ('sesion', 'pago', 'pedido', 'inventario',
                             'catalogo', 'cuenta', 'seguridad', 'otro'));

-- La llave vieja servía para las consultas por usuario; se conserva como índice
CREATE INDEX ix_bitacora_usuario_fecha ON admin.bitacora (correo_usuario, fecha);

-- La categoría de un evento, por el prefijo de su nombre. «otro» existe para
-- no perder el registro de un evento nuevo que aún no tenga categoría: si el
-- INSERT fallara, el bus de eventos solo dejaría una línea en el log.
CREATE FUNCTION admin.categoria_de_evento(p_evento VARCHAR)
RETURNS VARCHAR(20)
LANGUAGE sql IMMUTABLE AS $$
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
$$;

-- El servidor inserta sin categoría (admin.repository.js): la pone la base
CREATE FUNCTION admin.fijar_categoria_de_bitacora() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.categoria IS NULL THEN
        NEW.categoria := admin.categoria_de_evento(NEW.evento);
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER tg_bitacora_categoria
    BEFORE INSERT ON admin.bitacora
    FOR EACH ROW EXECUTE FUNCTION admin.fijar_categoria_de_bitacora();

-- Las filas que ya existen necesitan su categoría, pero la bitácora es de
-- solo inserción y tg_bitacora_solo_insercion rechaza el UPDATE. Se apaga
-- solo para llenar esta columna nueva, sin tocar ningún dato registrado, y
-- se vuelve a encender enseguida. Todo va en la transacción de la
-- migración: si algo falla, el trigger queda como estaba.
ALTER TABLE admin.bitacora DISABLE TRIGGER tg_bitacora_solo_insercion;

UPDATE admin.bitacora SET categoria = admin.categoria_de_evento(evento);

ALTER TABLE admin.bitacora ENABLE TRIGGER tg_bitacora_solo_insercion;

ALTER TABLE admin.bitacora ALTER COLUMN categoria SET NOT NULL;

-- Consultas de la bitácora por categoría y fecha (logs de auditoría, reporte 10)
CREATE INDEX ix_bitacora_categoria_fecha ON admin.bitacora (categoria, fecha);
