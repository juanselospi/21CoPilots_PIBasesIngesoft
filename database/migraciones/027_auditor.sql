-- =====================================================================
-- 027 — perfil de auditor
-- Historia/tarea: HU-30 (SCRUM-218)
-- Justificación: modelo-datos.md § 4, C-33
-- Con la propuesta de cambios-siguiente-sprint.md: el cliente (Daniel)
-- todavía no confirmó qué puede ver el auditor ni quién crea su cuenta.
-- =====================================================================

-- Tercer perfil: solo lectura de la bitácora y los reportes. Es una
-- especialización de usuarios.usuario, igual que administrador y cliente,
-- para que el rol salga de la tabla donde está el usuario y no de una
-- columna editable. Puede haber varios; su cuenta la crea un administrador
-- y se desactiva en vez de borrarse, como la de un empleado (016).
CREATE TABLE admin.auditor (
    correo_usuario  VARCHAR(255)  PRIMARY KEY
        REFERENCES usuarios.usuario (correo) ON UPDATE CASCADE ON DELETE CASCADE,
    activo          BOOLEAN       NOT NULL DEFAULT true,
    creado_por      VARCHAR(255)  NOT NULL
        REFERENCES admin.administrador (correo_usuario) ON UPDATE CASCADE
);

CREATE INDEX ix_auditor_creado_por ON admin.auditor (creado_por);

-- Un auditor no puede ser también administrador ni cliente: si lo fuera,
-- tendría los permisos de esa tabla y dejaría de ser de solo lectura. Así,
-- además, las llaves foráneas a administrador (inventario, pedidos manuales)
-- y a cliente (carrito) lo rechazan. La especialización administrador–cliente
-- sigue traslapada (C-23): esta restricción es solo para el auditor.
CREATE FUNCTION admin.verificar_auditor_disjunto() RETURNS trigger
LANGUAGE plpgsql AS $$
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
$$;

CREATE TRIGGER tg_auditor_disjunto
    BEFORE INSERT OR UPDATE OF correo_usuario ON admin.auditor
    FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();

CREATE TRIGGER tg_administrador_disjunto_de_auditor
    BEFORE INSERT OR UPDATE OF correo_usuario ON admin.administrador
    FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();

CREATE TRIGGER tg_cliente_disjunto_de_auditor
    BEFORE INSERT OR UPDATE OF correo_usuario ON clientes.cliente
    FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();
