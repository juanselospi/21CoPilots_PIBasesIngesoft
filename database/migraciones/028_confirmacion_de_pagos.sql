-- =====================================================================
-- 028 — confirmar o rechazar pagos
-- Historia/tarea: SCRUM-223 (HU-32)
-- Justificación: modelo-datos.md § 4, C-29
-- =====================================================================

-- Un pago con SINPE Móvil queda pendiente con el número de comprobante que
-- da el cliente, hasta que un administrador lo revisa contra la cuenta del
-- negocio y lo confirma o lo rechaza. Contra entrega y efectivo se confirman
-- con «Pago recibido». Se guarda quién lo hizo, cuándo y, si se rechazó, por
-- qué. El CHECK de estado_pago ya admitía 'pendiente' desde la 008.
ALTER TABLE pagos.pago
    ADD COLUMN num_comprobante     VARCHAR(50),
    ADD COLUMN confirmado_por      VARCHAR(255)
        REFERENCES admin.administrador (correo_usuario) ON UPDATE CASCADE,
    ADD COLUMN fecha_confirmacion  TIMESTAMPTZ,
    ADD COLUMN motivo_rechazo      TEXT,

    ADD CONSTRAINT ck_pago_comprobante
        CHECK (num_comprobante IS NULL OR btrim(num_comprobante) <> ''),
    -- Quién y cuándo van juntos
    ADD CONSTRAINT ck_pago_confirmacion
        CHECK ((confirmado_por IS NULL) = (fecha_confirmacion IS NULL)),
    -- Un pago revisado por un administrador ya no está pendiente
    ADD CONSTRAINT ck_pago_revisado_no_pendiente
        CHECK (confirmado_por IS NULL OR estado_pago <> 'pendiente'),
    -- Solo un pago rechazado lleva motivo, y si lo rechazó un administrador
    -- el motivo es obligatorio. La pasarela rechaza sin administrador ni motivo.
    ADD CONSTRAINT ck_pago_motivo_rechazo
        CHECK ((estado_pago = 'rechazado' OR motivo_rechazo IS NULL)
               AND (estado_pago <> 'rechazado' OR confirmado_por IS NULL
                    OR btrim(coalesce(motivo_rechazo, '')) <> ''));

-- El filtro «pago por confirmar» del panel
CREATE INDEX ix_pago_pendiente ON pagos.pago (fecha) WHERE estado_pago = 'pendiente';

-- Un pago aprobado o rechazado no vuelve atrás: si hubo un error, se
-- registra otro pago, así queda el rastro de lo que pasó.
CREATE FUNCTION pagos.rechazar_cambio_de_pago_cerrado() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.estado_pago <> 'pendiente' AND NEW.estado_pago IS DISTINCT FROM OLD.estado_pago THEN
        RAISE EXCEPTION 'El pago % ya está % y no puede pasar a %',
            OLD.num_referencia, OLD.estado_pago, NEW.estado_pago
            USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_pago_estado_cerrado';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER tg_pago_estado_cerrado
    BEFORE UPDATE OF estado_pago ON pagos.pago
    FOR EACH ROW EXECUTE FUNCTION pagos.rechazar_cambio_de_pago_cerrado();
