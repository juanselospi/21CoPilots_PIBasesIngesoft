-- =====================================================================
-- DDL completo de DC Hobbies Cultura Geek Online (PostgreSQL)
-- GENERADO AUTOMÁTICAMENTE con `npm run db:dump`. No lo edite a mano:
-- los cambios se hacen con migraciones en database/migraciones/.
-- =====================================================================
--
-- PostgreSQL database dump
--



SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: admin; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA admin;


--
-- Name: catalogo; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA catalogo;


--
-- Name: clientes; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA clientes;


--
-- Name: facturacion; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA facturacion;


--
-- Name: inventario; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA inventario;


--
-- Name: pagos; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA pagos;


--
-- Name: pedidos; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA pedidos;


--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS '';


--
-- Name: reportes; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA reportes;


--
-- Name: usuarios; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA usuarios;


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: categoria_de_evento(character varying); Type: FUNCTION; Schema: admin; Owner: -
--

CREATE FUNCTION admin.categoria_de_evento(p_evento character varying) RETURNS character varying
    LANGUAGE sql IMMUTABLE
    AS $$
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


--
-- Name: fijar_categoria_de_bitacora(); Type: FUNCTION; Schema: admin; Owner: -
--

CREATE FUNCTION admin.fijar_categoria_de_bitacora() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.categoria IS NULL THEN
        NEW.categoria := admin.categoria_de_evento(NEW.evento);
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: verificar_auditor_disjunto(); Type: FUNCTION; Schema: admin; Owner: -
--

CREATE FUNCTION admin.verificar_auditor_disjunto() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: rechazar_cambio_de_pago_cerrado(); Type: FUNCTION; Schema: pagos; Owner: -
--

CREATE FUNCTION pagos.rechazar_cambio_de_pago_cerrado() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF OLD.estado_pago <> 'pendiente' AND NEW.estado_pago IS DISTINCT FROM OLD.estado_pago THEN
        RAISE EXCEPTION 'El pago % ya está % y no puede pasar a %',
            OLD.num_referencia, OLD.estado_pago, NEW.estado_pago
            USING ERRCODE = 'check_violation', CONSTRAINT = 'ck_pago_estado_cerrado';
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: verificar_saldo_credito(); Type: FUNCTION; Schema: pagos; Owner: -
--

CREATE FUNCTION pagos.verificar_saldo_credito() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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
$$;


--
-- Name: datos_de_venta(character varying); Type: FUNCTION; Schema: pedidos; Owner: -
--

CREATE FUNCTION pedidos.datos_de_venta(p_sku character varying) RETURNS TABLE(nombre_producto character varying, familia character varying, costo_unitario numeric, margen_aplicado numeric, margen_familia numeric)
    LANGUAGE sql STABLE
    AS $$
    SELECT p.nombre,
           f.nombre,
           round(p.item * (1 + coalesce(p.importacion, f.importacion) / 100), 2),
           coalesce(p.margen_ganancia, f.margen_ganancia),
           f.margen_ganancia
      FROM catalogo.producto p
      JOIN catalogo.familia  f ON f.nombre = p.categoria
     WHERE p.sku = p_sku
$$;


--
-- Name: fijar_datos_de_venta(); Type: FUNCTION; Schema: pedidos; Owner: -
--

CREATE FUNCTION pedidos.fijar_datos_de_venta() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: llenar_datos_de_venta_de_linea(); Type: FUNCTION; Schema: pedidos; Owner: -
--

CREATE FUNCTION pedidos.llenar_datos_de_venta_de_linea() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: llenar_datos_de_venta_del_pedido(); Type: FUNCTION; Schema: pedidos; Owner: -
--

CREATE FUNCTION pedidos.llenar_datos_de_venta_del_pedido() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: fijar_fecha_actualizacion(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fijar_fecha_actualizacion() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.fecha_actualizacion := now();
    RETURN NEW;
END;
$$;


--
-- Name: rechazar_modificacion(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rechazar_modificacion() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION 'La tabla %.% es de solo inserción: no admite %',
        TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'restrict_violation';
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: administrador; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.administrador (
    correo_usuario character varying(255) NOT NULL,
    es_propietario boolean DEFAULT false NOT NULL,
    creado_por character varying(255),
    activo boolean DEFAULT true NOT NULL,
    CONSTRAINT ck_administrador_creador CHECK (((creado_por)::text <> (correo_usuario)::text)),
    CONSTRAINT ck_administrador_propietario_activo CHECK ((activo OR (NOT es_propietario)))
);


--
-- Name: auditor; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.auditor (
    correo_usuario character varying(255) NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    creado_por character varying(255) NOT NULL
);


--
-- Name: bitacora; Type: TABLE; Schema: admin; Owner: -
--

CREATE TABLE admin.bitacora (
    correo_usuario character varying(255),
    fecha timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    evento character varying(40) NOT NULL,
    entidad character varying(40),
    entidad_id character varying(100),
    valor_anterior jsonb,
    valor_nuevo jsonb,
    id bigint NOT NULL,
    correo_intentado character varying(255),
    ip inet,
    categoria character varying(20) NOT NULL,
    CONSTRAINT ck_bitacora_categoria CHECK (((categoria)::text = ANY ((ARRAY['sesion'::character varying, 'pago'::character varying, 'pedido'::character varying, 'inventario'::character varying, 'catalogo'::character varying, 'cuenta'::character varying, 'seguridad'::character varying, 'otro'::character varying])::text[]))),
    CONSTRAINT ck_bitacora_correo_intentado CHECK (((correo_intentado IS NULL) OR (btrim((correo_intentado)::text) <> ''::text))),
    CONSTRAINT ck_bitacora_evento CHECK ((btrim((evento)::text) <> ''::text)),
    CONSTRAINT ck_bitacora_un_correo CHECK (((correo_usuario IS NULL) OR (correo_intentado IS NULL)))
);


--
-- Name: bitacora_id_seq; Type: SEQUENCE; Schema: admin; Owner: -
--

ALTER TABLE admin.bitacora ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME admin.bitacora_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: familia; Type: TABLE; Schema: catalogo; Owner: -
--

CREATE TABLE catalogo.familia (
    nombre character varying(100) NOT NULL,
    descripcion text,
    importacion numeric(6,2) DEFAULT 0 NOT NULL,
    margen_ganancia numeric(6,2) DEFAULT 0 NOT NULL,
    activa boolean DEFAULT true NOT NULL,
    CONSTRAINT ck_familia_importacion CHECK ((importacion >= (0)::numeric)),
    CONSTRAINT ck_familia_margen CHECK ((margen_ganancia > ('-100'::integer)::numeric)),
    CONSTRAINT ck_familia_nombre CHECK ((btrim((nombre)::text) <> ''::text))
);


--
-- Name: producto; Type: TABLE; Schema: catalogo; Owner: -
--

CREATE TABLE catalogo.producto (
    sku character varying(50) NOT NULL,
    nombre character varying(200) NOT NULL,
    item numeric(12,2) NOT NULL,
    importacion numeric(6,2),
    margen_ganancia numeric(6,2),
    tasa_impuesto numeric(5,2) DEFAULT 13 NOT NULL,
    categoria character varying(100) NOT NULL,
    proveedor character varying(150),
    descripcion text,
    stock integer DEFAULT 0 NOT NULL,
    imagen character varying(500),
    contrapedido boolean DEFAULT false NOT NULL,
    estado character varying(20) DEFAULT 'activo'::character varying NOT NULL,
    existencia_minima integer DEFAULT 2 NOT NULL,
    CONSTRAINT ck_producto_categoria CHECK ((btrim((categoria)::text) <> ''::text)),
    CONSTRAINT ck_producto_estado CHECK (((estado)::text = ANY ((ARRAY['activo'::character varying, 'descontinuado'::character varying, 'eliminado'::character varying])::text[]))),
    CONSTRAINT ck_producto_existencia_minima CHECK ((existencia_minima >= 0)),
    CONSTRAINT ck_producto_importacion CHECK ((importacion >= (0)::numeric)),
    CONSTRAINT ck_producto_item CHECK ((item >= (0)::numeric)),
    CONSTRAINT ck_producto_margen CHECK ((margen_ganancia > ('-100'::integer)::numeric)),
    CONSTRAINT ck_producto_nombre CHECK ((btrim((nombre)::text) <> ''::text)),
    CONSTRAINT ck_producto_sku_normalizado CHECK ((((sku)::text = upper(btrim((sku)::text))) AND ((sku)::text <> ''::text))),
    CONSTRAINT ck_producto_stock CHECK ((stock >= 0)),
    CONSTRAINT ck_producto_tasa_impuesto CHECK (((tasa_impuesto >= (0)::numeric) AND (tasa_impuesto <= (100)::numeric)))
);


--
-- Name: cliente; Type: TABLE; Schema: clientes; Owner: -
--

CREATE TABLE clientes.cliente (
    correo_usuario character varying(255) NOT NULL,
    cedula character varying(20) NOT NULL,
    direccion_exacta text,
    num_compras integer DEFAULT 0 NOT NULL,
    fecha_aceptacion_terminos timestamp with time zone,
    provincia character varying(10),
    canton character varying(60),
    distrito character varying(60),
    CONSTRAINT ck_cliente_cedula CHECK ((btrim((cedula)::text) <> ''::text)),
    CONSTRAINT ck_cliente_direccion_por_partes CHECK ((((provincia IS NULL) AND (canton IS NULL) AND (distrito IS NULL)) OR ((provincia IS NOT NULL) AND (COALESCE(btrim((canton)::text), ''::text) <> ''::text) AND (COALESCE(btrim((distrito)::text), ''::text) <> ''::text) AND (COALESCE(btrim(direccion_exacta), ''::text) <> ''::text)))),
    CONSTRAINT ck_cliente_num_compras CHECK ((num_compras >= 0)),
    CONSTRAINT ck_cliente_provincia CHECK (((provincia)::text = ANY ((ARRAY['San José'::character varying, 'Alajuela'::character varying, 'Cartago'::character varying, 'Heredia'::character varying, 'Guanacaste'::character varying, 'Puntarenas'::character varying, 'Limón'::character varying])::text[])))
);


--
-- Name: cliente_telefono; Type: TABLE; Schema: clientes; Owner: -
--

CREATE TABLE clientes.cliente_telefono (
    correo_usuario character varying(255) NOT NULL,
    telefono character varying(20) NOT NULL,
    CONSTRAINT ck_cliente_telefono CHECK ((btrim((telefono)::text) <> ''::text))
);


--
-- Name: credito; Type: TABLE; Schema: clientes; Owner: -
--

CREATE TABLE clientes.credito (
    correo_cliente character varying(255) NOT NULL,
    fecha timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    monto numeric(12,2) NOT NULL,
    motivo text NOT NULL,
    num_carrito_pedido integer,
    CONSTRAINT ck_credito_monto CHECK ((monto > (0)::numeric)),
    CONSTRAINT ck_credito_motivo CHECK ((btrim(motivo) <> ''::text))
);


--
-- Name: emisor; Type: TABLE; Schema: facturacion; Owner: -
--

CREATE TABLE facturacion.emisor (
    unica boolean DEFAULT true NOT NULL,
    razon_social character varying(200) NOT NULL,
    cedula_juridica character varying(20) NOT NULL,
    direccion text NOT NULL,
    CONSTRAINT ck_emisor_cedula CHECK ((btrim((cedula_juridica)::text) <> ''::text)),
    CONSTRAINT ck_emisor_direccion CHECK ((btrim(direccion) <> ''::text)),
    CONSTRAINT ck_emisor_razon_social CHECK ((btrim((razon_social)::text) <> ''::text)),
    CONSTRAINT ck_emisor_unica CHECK (unica)
);


--
-- Name: factura; Type: TABLE; Schema: facturacion; Owner: -
--

CREATE TABLE facturacion.factura (
    num_factura character varying(50) NOT NULL,
    fecha_emision timestamp with time zone DEFAULT now() NOT NULL,
    num_referencia character varying(100) NOT NULL,
    CONSTRAINT ck_factura_numero CHECK ((btrim((num_factura)::text) <> ''::text))
);


--
-- Name: producto_administra; Type: TABLE; Schema: inventario; Owner: -
--

CREATE TABLE inventario.producto_administra (
    sku character varying(50) NOT NULL,
    correo_administrador character varying(255),
    fecha timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    cantidad integer NOT NULL,
    tipo character varying(20) NOT NULL,
    costo_unitario numeric(12,2),
    motivo text,
    CONSTRAINT ck_producto_administra_cantidad CHECK ((cantidad <> 0)),
    CONSTRAINT ck_producto_administra_costo CHECK ((costo_unitario >= (0)::numeric)),
    CONSTRAINT ck_producto_administra_motivo CHECK ((((tipo)::text <> 'ajuste'::text) OR (btrim(COALESCE(motivo, ''::text)) <> ''::text))),
    CONSTRAINT ck_producto_administra_responsable CHECK (((correo_administrador IS NOT NULL) OR ((tipo)::text = ANY ((ARRAY['venta_en_linea'::character varying, 'reposicion'::character varying])::text[])))),
    CONSTRAINT ck_producto_administra_tipo CHECK (((tipo)::text = ANY ((ARRAY['ingreso'::character varying, 'ajuste'::character varying, 'venta_externa'::character varying, 'venta_en_linea'::character varying, 'reposicion'::character varying])::text[])))
);


--
-- Name: pago; Type: TABLE; Schema: pagos; Owner: -
--

CREATE TABLE pagos.pago (
    num_referencia character varying(100) NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    monto numeric(12,2) NOT NULL,
    metodo_pago character varying(20) NOT NULL,
    estado_pago character varying(20) DEFAULT 'pendiente'::character varying NOT NULL,
    correo_cliente character varying(255) NOT NULL,
    num_carrito integer NOT NULL,
    num_comprobante character varying(50),
    confirmado_por character varying(255),
    fecha_confirmacion timestamp with time zone,
    motivo_rechazo text,
    CONSTRAINT ck_pago_comprobante CHECK (((num_comprobante IS NULL) OR (btrim((num_comprobante)::text) <> ''::text))),
    CONSTRAINT ck_pago_confirmacion CHECK (((confirmado_por IS NULL) = (fecha_confirmacion IS NULL))),
    CONSTRAINT ck_pago_estado CHECK (((estado_pago)::text = ANY ((ARRAY['pendiente'::character varying, 'aprobado'::character varying, 'rechazado'::character varying])::text[]))),
    CONSTRAINT ck_pago_metodo CHECK (((metodo_pago)::text = ANY ((ARRAY['tarjeta'::character varying, 'sinpe_movil'::character varying, 'efectivo'::character varying, 'datafono'::character varying, 'contra_entrega'::character varying, 'credito'::character varying])::text[]))),
    CONSTRAINT ck_pago_monto CHECK ((monto >= (0)::numeric)),
    CONSTRAINT ck_pago_motivo_rechazo CHECK (((((estado_pago)::text = 'rechazado'::text) OR (motivo_rechazo IS NULL)) AND (((estado_pago)::text <> 'rechazado'::text) OR (confirmado_por IS NULL) OR (btrim(COALESCE(motivo_rechazo, ''::text)) <> ''::text)))),
    CONSTRAINT ck_pago_referencia CHECK ((btrim((num_referencia)::text) <> ''::text)),
    CONSTRAINT ck_pago_revisado_no_pendiente CHECK (((confirmado_por IS NULL) OR ((estado_pago)::text <> 'pendiente'::text)))
);


--
-- Name: agrega; Type: TABLE; Schema: pedidos; Owner: -
--

CREATE TABLE pedidos.agrega (
    correo_cliente character varying(255) NOT NULL,
    num_carrito integer NOT NULL,
    sku character varying(50) NOT NULL,
    cantidad_solicitada integer NOT NULL,
    precio_unitario numeric(12,2) NOT NULL,
    tasa_impuesto_aplicada numeric(5,2) NOT NULL,
    nombre_producto character varying(200),
    familia character varying(100),
    costo_unitario numeric(12,2),
    margen_aplicado numeric(6,2),
    margen_familia numeric(6,2),
    CONSTRAINT ck_agrega_cantidad CHECK ((cantidad_solicitada > 0)),
    CONSTRAINT ck_agrega_costo_unitario CHECK ((costo_unitario >= (0)::numeric)),
    CONSTRAINT ck_agrega_datos_venta CHECK ((num_nonnulls(nombre_producto, familia, costo_unitario, margen_aplicado, margen_familia) = ANY (ARRAY[0, 5]))),
    CONSTRAINT ck_agrega_precio CHECK ((precio_unitario >= (0)::numeric)),
    CONSTRAINT ck_agrega_tasa CHECK (((tasa_impuesto_aplicada >= (0)::numeric) AND (tasa_impuesto_aplicada <= (100)::numeric)))
);


--
-- Name: carrito; Type: TABLE; Schema: pedidos; Owner: -
--

CREATE TABLE pedidos.carrito (
    correo_cliente character varying(255) NOT NULL,
    num_carrito integer NOT NULL,
    estado_carrito character varying(20) DEFAULT 'activo'::character varying NOT NULL,
    fecha_creacion timestamp with time zone DEFAULT now() NOT NULL,
    fecha_actualizacion timestamp with time zone DEFAULT now() NOT NULL,
    fecha_cierre timestamp with time zone,
    CONSTRAINT ck_carrito_cierre CHECK ((((estado_carrito)::text = 'activo'::text) = (fecha_cierre IS NULL))),
    CONSTRAINT ck_carrito_estado CHECK (((estado_carrito)::text = ANY ((ARRAY['activo'::character varying, 'convertido'::character varying])::text[]))),
    CONSTRAINT ck_carrito_num CHECK ((num_carrito > 0))
);


--
-- Name: historial_estado; Type: TABLE; Schema: pedidos; Owner: -
--

CREATE TABLE pedidos.historial_estado (
    correo_cliente character varying(255) NOT NULL,
    num_carrito integer NOT NULL,
    estado character varying(20) NOT NULL,
    fecha timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT ck_historial_estado CHECK (((estado)::text = ANY ((ARRAY['colocado'::character varying, 'procesado'::character varying, 'en_transito'::character varying, 'finalizado'::character varying, 'cancelado'::character varying, 'en_disputa'::character varying])::text[])))
);


--
-- Name: oferta; Type: TABLE; Schema: pedidos; Owner: -
--

CREATE TABLE pedidos.oferta (
    codigo_oferta character varying(30) NOT NULL,
    nombre character varying(150) NOT NULL,
    descripcion text,
    fecha_inicio date NOT NULL,
    fecha_fin date NOT NULL,
    porcentaje_descuento numeric(5,2) NOT NULL,
    monto_minimo numeric(12,2) DEFAULT 0 NOT NULL,
    nivel_fidelidad_minimo smallint DEFAULT 1 NOT NULL,
    CONSTRAINT ck_oferta_codigo_normalizado CHECK ((((codigo_oferta)::text = upper(btrim((codigo_oferta)::text))) AND ((codigo_oferta)::text <> ''::text))),
    CONSTRAINT ck_oferta_monto_minimo CHECK ((monto_minimo >= (0)::numeric)),
    CONSTRAINT ck_oferta_nivel CHECK ((nivel_fidelidad_minimo > 0)),
    CONSTRAINT ck_oferta_porcentaje CHECK (((porcentaje_descuento > (0)::numeric) AND (porcentaje_descuento <= (100)::numeric))),
    CONSTRAINT ck_oferta_vigencia CHECK ((fecha_fin >= fecha_inicio))
);


--
-- Name: pedido; Type: TABLE; Schema: pedidos; Owner: -
--

CREATE TABLE pedidos.pedido (
    correo_cliente character varying(255) NOT NULL,
    num_carrito integer NOT NULL,
    fecha_pedido_realizado timestamp with time zone DEFAULT now() NOT NULL,
    fecha_entrega timestamp with time zone,
    modalidad_entrega character varying(20) NOT NULL,
    direccion_exacta text,
    costo_entrega numeric(12,2) DEFAULT 0 NOT NULL,
    codigo_oferta character varying(30),
    canal character varying(20) DEFAULT 'web'::character varying NOT NULL,
    creado_por character varying(255),
    nombre_destinatario character varying(150),
    telefono_destinatario character varying(20),
    provincia character varying(10),
    canton character varying(60),
    distrito character varying(60),
    CONSTRAINT ck_pedido_canal CHECK (((canal)::text = ANY ((ARRAY['web'::character varying, 'whatsapp'::character varying, 'facebook'::character varying, 'telefono'::character varying, 'presencial'::character varying])::text[]))),
    CONSTRAINT ck_pedido_costo_entrega CHECK ((costo_entrega >= (0)::numeric)),
    CONSTRAINT ck_pedido_destinatario CHECK (((nombre_destinatario IS NULL) OR (btrim((nombre_destinatario)::text) <> ''::text))),
    CONSTRAINT ck_pedido_direccion_por_partes CHECK ((((provincia IS NULL) AND (canton IS NULL) AND (distrito IS NULL)) OR ((provincia IS NOT NULL) AND (COALESCE(btrim((canton)::text), ''::text) <> ''::text) AND (COALESCE(btrim((distrito)::text), ''::text) <> ''::text) AND (COALESCE(btrim(direccion_exacta), ''::text) <> ''::text)))),
    CONSTRAINT ck_pedido_fecha_entrega CHECK (((fecha_entrega IS NULL) OR (fecha_entrega >= fecha_pedido_realizado))),
    CONSTRAINT ck_pedido_modalidad CHECK (((modalidad_entrega)::text = ANY ((ARRAY['mensajero'::character varying, 'uber_flash'::character varying, 'correos_cr'::character varying, 'entrega_personal'::character varying])::text[]))),
    CONSTRAINT ck_pedido_provincia CHECK (((provincia)::text = ANY ((ARRAY['San José'::character varying, 'Alajuela'::character varying, 'Cartago'::character varying, 'Heredia'::character varying, 'Guanacaste'::character varying, 'Puntarenas'::character varying, 'Limón'::character varying])::text[]))),
    CONSTRAINT ck_pedido_telefono_destinatario CHECK (((telefono_destinatario IS NULL) OR (btrim((telefono_destinatario)::text) <> ''::text)))
);


--
-- Name: tarifa_envio; Type: TABLE; Schema: pedidos; Owner: -
--

CREATE TABLE pedidos.tarifa_envio (
    modalidad character varying(20) NOT NULL,
    monto numeric(12,2) DEFAULT 0 NOT NULL,
    CONSTRAINT ck_tarifa_envio_modalidad CHECK (((modalidad)::text = ANY ((ARRAY['mensajero'::character varying, 'uber_flash'::character varying, 'correos_cr'::character varying, 'entrega_personal'::character varying])::text[]))),
    CONSTRAINT ck_tarifa_envio_monto CHECK ((monto >= (0)::numeric))
);


--
-- Name: v_estado_pedido; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_estado_pedido AS
 SELECT DISTINCT ON (correo_cliente, num_carrito) correo_cliente,
    num_carrito,
    estado,
    fecha AS fecha_estado
   FROM pedidos.historial_estado h
  ORDER BY correo_cliente, num_carrito, fecha DESC;


--
-- Name: v_existencias; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_existencias AS
 SELECT p.sku,
    p.nombre,
    p.categoria,
    p.stock,
    p.item,
    COALESCE(p.importacion, f.importacion) AS importacion,
    (p.item * ((1)::numeric + (COALESCE(p.importacion, f.importacion) / (100)::numeric))) AS costo_total,
    COALESCE(p.margen_ganancia, f.margen_ganancia) AS margen_ganancia,
    (p.importacion IS NULL) AS importacion_heredada,
    (p.margen_ganancia IS NULL) AS margen_heredado,
    p.tasa_impuesto,
    p.contrapedido,
    p.existencia_minima,
    (((p.estado)::text = 'activo'::text) AND (p.existencia_minima > 0) AND (p.stock <= p.existencia_minima)) AS bajo_minimo
   FROM (catalogo.producto p
     JOIN catalogo.familia f ON (((f.nombre)::text = (p.categoria)::text)))
  WHERE ((p.estado)::text <> 'eliminado'::text);


--
-- Name: usuario; Type: TABLE; Schema: usuarios; Owner: -
--

CREATE TABLE usuarios.usuario (
    correo character varying(255) NOT NULL,
    contrasena character varying(255) NOT NULL,
    nombre character varying(150) NOT NULL,
    CONSTRAINT ck_usuario_correo CHECK (((correo)::text ~~ '%_@_%'::text)),
    CONSTRAINT ck_usuario_correo_normalizado CHECK (((correo)::text = lower(btrim((correo)::text)))),
    CONSTRAINT ck_usuario_nombre CHECK ((btrim((nombre)::text) <> ''::text))
);


--
-- Name: v_lineas_venta; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_lineas_venta AS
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
    round(((a.cantidad_solicitada)::numeric * a.precio_unitario), 2) AS venta,
    round(((a.cantidad_solicitada)::numeric * a.costo_unitario), 2) AS costo,
    (round(((a.cantidad_solicitada)::numeric * a.precio_unitario), 2) - round(((a.cantidad_solicitada)::numeric * a.costo_unitario), 2)) AS utilidad
   FROM (((pedidos.pedido pe
     JOIN pedidos.agrega a ON ((((a.correo_cliente)::text = (pe.correo_cliente)::text) AND (a.num_carrito = pe.num_carrito))))
     JOIN usuarios.usuario u ON (((u.correo)::text = (pe.correo_cliente)::text)))
     LEFT JOIN reportes.v_estado_pedido ep ON ((((ep.correo_cliente)::text = (pe.correo_cliente)::text) AND (ep.num_carrito = pe.num_carrito))))
  WHERE ((ep.estado)::text IS DISTINCT FROM 'cancelado'::text);


--
-- Name: v_pedidos_por_cliente; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_pedidos_por_cliente AS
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
   FROM ((((pedidos.pedido pe
     JOIN clientes.cliente cl ON (((cl.correo_usuario)::text = (pe.correo_cliente)::text)))
     JOIN usuarios.usuario u ON (((u.correo)::text = (pe.correo_cliente)::text)))
     JOIN LATERAL ( SELECT COALESCE(sum(((a.cantidad_solicitada)::numeric * a.precio_unitario)), (0)::numeric) AS subtotal,
            COALESCE(sum(((((a.cantidad_solicitada)::numeric * a.precio_unitario) * a.tasa_impuesto_aplicada) / (100)::numeric)), (0)::numeric) AS impuesto
           FROM pedidos.agrega a
          WHERE (((a.correo_cliente)::text = (pe.correo_cliente)::text) AND (a.num_carrito = pe.num_carrito))) lineas ON (true))
     LEFT JOIN reportes.v_estado_pedido ep ON ((((ep.correo_cliente)::text = (pe.correo_cliente)::text) AND (ep.num_carrito = pe.num_carrito))));


--
-- Name: v_registro_mercancia; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_registro_mercancia AS
 SELECT pa.sku,
    p.nombre,
    pa.fecha,
    pa.cantidad,
    pa.correo_administrador,
    pa.tipo,
    pa.costo_unitario,
    pa.motivo
   FROM (inventario.producto_administra pa
     JOIN catalogo.producto p ON (((p.sku)::text = (pa.sku)::text)));


--
-- Name: v_saldo_credito; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_saldo_credito AS
 SELECT c.correo_cliente,
    c.otorgado,
    COALESCE(u.usado, (0)::numeric) AS usado,
    (c.otorgado - COALESCE(u.usado, (0)::numeric)) AS saldo
   FROM (( SELECT credito.correo_cliente,
            sum(credito.monto) AS otorgado
           FROM clientes.credito
          GROUP BY credito.correo_cliente) c
     LEFT JOIN ( SELECT pago.correo_cliente,
            sum(pago.monto) AS usado
           FROM pagos.pago
          WHERE (((pago.metodo_pago)::text = 'credito'::text) AND ((pago.estado_pago)::text <> 'rechazado'::text))
          GROUP BY pago.correo_cliente) u ON (((u.correo_cliente)::text = (c.correo_cliente)::text)));


--
-- Name: v_venta_por_producto; Type: VIEW; Schema: reportes; Owner: -
--

CREATE VIEW reportes.v_venta_por_producto AS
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


--
-- Name: recuperacion; Type: TABLE; Schema: usuarios; Owner: -
--

CREATE TABLE usuarios.recuperacion (
    token_hash character varying(128) NOT NULL,
    correo_usuario character varying(255) NOT NULL,
    fecha_creacion timestamp with time zone DEFAULT now() NOT NULL,
    fecha_vencimiento timestamp with time zone NOT NULL,
    fecha_uso timestamp with time zone,
    CONSTRAINT ck_recuperacion_uso CHECK (((fecha_uso IS NULL) OR (fecha_uso >= fecha_creacion))),
    CONSTRAINT ck_recuperacion_vigencia CHECK ((fecha_vencimiento > fecha_creacion))
);


--
-- Name: sesion; Type: TABLE; Schema: usuarios; Owner: -
--

CREATE TABLE usuarios.sesion (
    correo_usuario character varying(255) NOT NULL,
    token_hash character varying(128) NOT NULL,
    fecha_creacion timestamp with time zone DEFAULT now() NOT NULL,
    fecha_vencimiento timestamp with time zone NOT NULL,
    CONSTRAINT ck_sesion_vigencia CHECK ((fecha_vencimiento > fecha_creacion))
);


--
-- Name: administrador administrador_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.administrador
    ADD CONSTRAINT administrador_pkey PRIMARY KEY (correo_usuario);


--
-- Name: auditor auditor_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.auditor
    ADD CONSTRAINT auditor_pkey PRIMARY KEY (correo_usuario);


--
-- Name: bitacora bitacora_pkey; Type: CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.bitacora
    ADD CONSTRAINT bitacora_pkey PRIMARY KEY (id);


--
-- Name: familia familia_pkey; Type: CONSTRAINT; Schema: catalogo; Owner: -
--

ALTER TABLE ONLY catalogo.familia
    ADD CONSTRAINT familia_pkey PRIMARY KEY (nombre);


--
-- Name: producto producto_pkey; Type: CONSTRAINT; Schema: catalogo; Owner: -
--

ALTER TABLE ONLY catalogo.producto
    ADD CONSTRAINT producto_pkey PRIMARY KEY (sku);


--
-- Name: cliente cliente_pkey; Type: CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (correo_usuario);


--
-- Name: cliente_telefono cliente_telefono_pkey; Type: CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.cliente_telefono
    ADD CONSTRAINT cliente_telefono_pkey PRIMARY KEY (correo_usuario, telefono);


--
-- Name: credito credito_pkey; Type: CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.credito
    ADD CONSTRAINT credito_pkey PRIMARY KEY (correo_cliente, fecha);


--
-- Name: cliente ux_cliente_cedula; Type: CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.cliente
    ADD CONSTRAINT ux_cliente_cedula UNIQUE (cedula);


--
-- Name: emisor emisor_pkey; Type: CONSTRAINT; Schema: facturacion; Owner: -
--

ALTER TABLE ONLY facturacion.emisor
    ADD CONSTRAINT emisor_pkey PRIMARY KEY (unica);


--
-- Name: factura factura_pkey; Type: CONSTRAINT; Schema: facturacion; Owner: -
--

ALTER TABLE ONLY facturacion.factura
    ADD CONSTRAINT factura_pkey PRIMARY KEY (num_factura);


--
-- Name: factura ux_factura_pago; Type: CONSTRAINT; Schema: facturacion; Owner: -
--

ALTER TABLE ONLY facturacion.factura
    ADD CONSTRAINT ux_factura_pago UNIQUE (num_referencia);


--
-- Name: producto_administra producto_administra_pkey; Type: CONSTRAINT; Schema: inventario; Owner: -
--

ALTER TABLE ONLY inventario.producto_administra
    ADD CONSTRAINT producto_administra_pkey PRIMARY KEY (sku, fecha);


--
-- Name: pago pago_pkey; Type: CONSTRAINT; Schema: pagos; Owner: -
--

ALTER TABLE ONLY pagos.pago
    ADD CONSTRAINT pago_pkey PRIMARY KEY (num_referencia);


--
-- Name: agrega agrega_pkey; Type: CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.agrega
    ADD CONSTRAINT agrega_pkey PRIMARY KEY (correo_cliente, num_carrito, sku);


--
-- Name: carrito carrito_pkey; Type: CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.carrito
    ADD CONSTRAINT carrito_pkey PRIMARY KEY (correo_cliente, num_carrito);


--
-- Name: historial_estado historial_estado_pkey; Type: CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.historial_estado
    ADD CONSTRAINT historial_estado_pkey PRIMARY KEY (correo_cliente, num_carrito, estado, fecha);


--
-- Name: oferta oferta_pkey; Type: CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.oferta
    ADD CONSTRAINT oferta_pkey PRIMARY KEY (codigo_oferta);


--
-- Name: pedido pedido_pkey; Type: CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.pedido
    ADD CONSTRAINT pedido_pkey PRIMARY KEY (correo_cliente, num_carrito);


--
-- Name: tarifa_envio tarifa_envio_pkey; Type: CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.tarifa_envio
    ADD CONSTRAINT tarifa_envio_pkey PRIMARY KEY (modalidad);


--
-- Name: recuperacion recuperacion_pkey; Type: CONSTRAINT; Schema: usuarios; Owner: -
--

ALTER TABLE ONLY usuarios.recuperacion
    ADD CONSTRAINT recuperacion_pkey PRIMARY KEY (token_hash);


--
-- Name: sesion sesion_pkey; Type: CONSTRAINT; Schema: usuarios; Owner: -
--

ALTER TABLE ONLY usuarios.sesion
    ADD CONSTRAINT sesion_pkey PRIMARY KEY (correo_usuario, token_hash);


--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: usuarios; Owner: -
--

ALTER TABLE ONLY usuarios.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (correo);


--
-- Name: ix_administrador_creado_por; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX ix_administrador_creado_por ON admin.administrador USING btree (creado_por);


--
-- Name: ix_auditor_creado_por; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX ix_auditor_creado_por ON admin.auditor USING btree (creado_por);


--
-- Name: ix_bitacora_categoria_fecha; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX ix_bitacora_categoria_fecha ON admin.bitacora USING btree (categoria, fecha);


--
-- Name: ix_bitacora_entidad; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX ix_bitacora_entidad ON admin.bitacora USING btree (entidad, entidad_id);


--
-- Name: ix_bitacora_fecha; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX ix_bitacora_fecha ON admin.bitacora USING btree (fecha);


--
-- Name: ix_bitacora_usuario_fecha; Type: INDEX; Schema: admin; Owner: -
--

CREATE INDEX ix_bitacora_usuario_fecha ON admin.bitacora USING btree (correo_usuario, fecha);


--
-- Name: ux_administrador_propietario; Type: INDEX; Schema: admin; Owner: -
--

CREATE UNIQUE INDEX ux_administrador_propietario ON admin.administrador USING btree (es_propietario) WHERE es_propietario;


--
-- Name: ix_producto_categoria; Type: INDEX; Schema: catalogo; Owner: -
--

CREATE INDEX ix_producto_categoria ON catalogo.producto USING btree (categoria);


--
-- Name: ix_producto_estado; Type: INDEX; Schema: catalogo; Owner: -
--

CREATE INDEX ix_producto_estado ON catalogo.producto USING btree (estado);


--
-- Name: ix_credito_pedido; Type: INDEX; Schema: clientes; Owner: -
--

CREATE INDEX ix_credito_pedido ON clientes.credito USING btree (correo_cliente, num_carrito_pedido);


--
-- Name: ix_producto_administra_administrador; Type: INDEX; Schema: inventario; Owner: -
--

CREATE INDEX ix_producto_administra_administrador ON inventario.producto_administra USING btree (correo_administrador);


--
-- Name: ix_pago_pedido; Type: INDEX; Schema: pagos; Owner: -
--

CREATE INDEX ix_pago_pedido ON pagos.pago USING btree (correo_cliente, num_carrito);


--
-- Name: ix_pago_pendiente; Type: INDEX; Schema: pagos; Owner: -
--

CREATE INDEX ix_pago_pendiente ON pagos.pago USING btree (fecha) WHERE ((estado_pago)::text = 'pendiente'::text);


--
-- Name: ix_agrega_sku; Type: INDEX; Schema: pedidos; Owner: -
--

CREATE INDEX ix_agrega_sku ON pedidos.agrega USING btree (sku);


--
-- Name: ix_pedido_creado_por; Type: INDEX; Schema: pedidos; Owner: -
--

CREATE INDEX ix_pedido_creado_por ON pedidos.pedido USING btree (creado_por);


--
-- Name: ix_pedido_fecha; Type: INDEX; Schema: pedidos; Owner: -
--

CREATE INDEX ix_pedido_fecha ON pedidos.pedido USING btree (fecha_pedido_realizado);


--
-- Name: ix_pedido_oferta; Type: INDEX; Schema: pedidos; Owner: -
--

CREATE INDEX ix_pedido_oferta ON pedidos.pedido USING btree (codigo_oferta);


--
-- Name: ux_carrito_activo_por_cliente; Type: INDEX; Schema: pedidos; Owner: -
--

CREATE UNIQUE INDEX ux_carrito_activo_por_cliente ON pedidos.carrito USING btree (correo_cliente) WHERE ((estado_carrito)::text = 'activo'::text);


--
-- Name: ix_recuperacion_usuario; Type: INDEX; Schema: usuarios; Owner: -
--

CREATE INDEX ix_recuperacion_usuario ON usuarios.recuperacion USING btree (correo_usuario);


--
-- Name: ux_sesion_token; Type: INDEX; Schema: usuarios; Owner: -
--

CREATE UNIQUE INDEX ux_sesion_token ON usuarios.sesion USING btree (token_hash);


--
-- Name: administrador tg_administrador_disjunto_de_auditor; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER tg_administrador_disjunto_de_auditor BEFORE INSERT OR UPDATE OF correo_usuario ON admin.administrador FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();


--
-- Name: auditor tg_auditor_disjunto; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER tg_auditor_disjunto BEFORE INSERT OR UPDATE OF correo_usuario ON admin.auditor FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();


--
-- Name: bitacora tg_bitacora_categoria; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER tg_bitacora_categoria BEFORE INSERT ON admin.bitacora FOR EACH ROW EXECUTE FUNCTION admin.fijar_categoria_de_bitacora();


--
-- Name: bitacora tg_bitacora_solo_insercion; Type: TRIGGER; Schema: admin; Owner: -
--

CREATE TRIGGER tg_bitacora_solo_insercion BEFORE DELETE OR UPDATE ON admin.bitacora FOR EACH ROW EXECUTE FUNCTION public.rechazar_modificacion();


--
-- Name: cliente tg_cliente_disjunto_de_auditor; Type: TRIGGER; Schema: clientes; Owner: -
--

CREATE TRIGGER tg_cliente_disjunto_de_auditor BEFORE INSERT OR UPDATE OF correo_usuario ON clientes.cliente FOR EACH ROW EXECUTE FUNCTION admin.verificar_auditor_disjunto();


--
-- Name: credito tg_credito_solo_insercion; Type: TRIGGER; Schema: clientes; Owner: -
--

CREATE TRIGGER tg_credito_solo_insercion BEFORE DELETE OR UPDATE ON clientes.credito FOR EACH ROW EXECUTE FUNCTION public.rechazar_modificacion();


--
-- Name: producto_administra tg_producto_administra_solo_insercion; Type: TRIGGER; Schema: inventario; Owner: -
--

CREATE TRIGGER tg_producto_administra_solo_insercion BEFORE DELETE OR UPDATE ON inventario.producto_administra FOR EACH ROW EXECUTE FUNCTION public.rechazar_modificacion();


--
-- Name: pago tg_pago_estado_cerrado; Type: TRIGGER; Schema: pagos; Owner: -
--

CREATE TRIGGER tg_pago_estado_cerrado BEFORE UPDATE OF estado_pago ON pagos.pago FOR EACH ROW EXECUTE FUNCTION pagos.rechazar_cambio_de_pago_cerrado();


--
-- Name: pago tg_pago_saldo_credito; Type: TRIGGER; Schema: pagos; Owner: -
--

CREATE TRIGGER tg_pago_saldo_credito BEFORE INSERT OR UPDATE OF monto, metodo_pago, estado_pago, correo_cliente ON pagos.pago FOR EACH ROW EXECUTE FUNCTION pagos.verificar_saldo_credito();


--
-- Name: agrega tg_agrega_datos_de_venta; Type: TRIGGER; Schema: pedidos; Owner: -
--

CREATE TRIGGER tg_agrega_datos_de_venta BEFORE INSERT ON pedidos.agrega FOR EACH ROW EXECUTE FUNCTION pedidos.llenar_datos_de_venta_de_linea();


--
-- Name: agrega tg_agrega_datos_venta_fijos; Type: TRIGGER; Schema: pedidos; Owner: -
--

CREATE TRIGGER tg_agrega_datos_venta_fijos BEFORE UPDATE ON pedidos.agrega FOR EACH ROW EXECUTE FUNCTION pedidos.fijar_datos_de_venta();


--
-- Name: carrito tg_carrito_fecha_actualizacion; Type: TRIGGER; Schema: pedidos; Owner: -
--

CREATE TRIGGER tg_carrito_fecha_actualizacion BEFORE UPDATE ON pedidos.carrito FOR EACH ROW EXECUTE FUNCTION public.fijar_fecha_actualizacion();


--
-- Name: historial_estado tg_historial_solo_insercion; Type: TRIGGER; Schema: pedidos; Owner: -
--

CREATE TRIGGER tg_historial_solo_insercion BEFORE DELETE OR UPDATE ON pedidos.historial_estado FOR EACH ROW EXECUTE FUNCTION public.rechazar_modificacion();


--
-- Name: pedido tg_pedido_datos_de_venta; Type: TRIGGER; Schema: pedidos; Owner: -
--

CREATE TRIGGER tg_pedido_datos_de_venta AFTER INSERT ON pedidos.pedido FOR EACH ROW EXECUTE FUNCTION pedidos.llenar_datos_de_venta_del_pedido();


--
-- Name: administrador administrador_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.administrador
    ADD CONSTRAINT administrador_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES usuarios.usuario(correo) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: administrador administrador_creado_por_fkey; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.administrador
    ADD CONSTRAINT administrador_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES admin.administrador(correo_usuario) ON UPDATE CASCADE;


--
-- Name: auditor auditor_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.auditor
    ADD CONSTRAINT auditor_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES usuarios.usuario(correo) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: auditor auditor_creado_por_fkey; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.auditor
    ADD CONSTRAINT auditor_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES admin.administrador(correo_usuario) ON UPDATE CASCADE;


--
-- Name: bitacora bitacora_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: admin; Owner: -
--

ALTER TABLE ONLY admin.bitacora
    ADD CONSTRAINT bitacora_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES usuarios.usuario(correo) ON UPDATE CASCADE;


--
-- Name: producto fk_producto_familia; Type: FK CONSTRAINT; Schema: catalogo; Owner: -
--

ALTER TABLE ONLY catalogo.producto
    ADD CONSTRAINT fk_producto_familia FOREIGN KEY (categoria) REFERENCES catalogo.familia(nombre) ON UPDATE CASCADE;


--
-- Name: cliente cliente_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.cliente
    ADD CONSTRAINT cliente_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES usuarios.usuario(correo) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: cliente_telefono cliente_telefono_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.cliente_telefono
    ADD CONSTRAINT cliente_telefono_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES clientes.cliente(correo_usuario) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: credito credito_correo_cliente_fkey; Type: FK CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.credito
    ADD CONSTRAINT credito_correo_cliente_fkey FOREIGN KEY (correo_cliente) REFERENCES clientes.cliente(correo_usuario) ON UPDATE CASCADE;


--
-- Name: credito credito_correo_cliente_num_carrito_pedido_fkey; Type: FK CONSTRAINT; Schema: clientes; Owner: -
--

ALTER TABLE ONLY clientes.credito
    ADD CONSTRAINT credito_correo_cliente_num_carrito_pedido_fkey FOREIGN KEY (correo_cliente, num_carrito_pedido) REFERENCES pedidos.pedido(correo_cliente, num_carrito) ON UPDATE CASCADE;


--
-- Name: factura factura_num_referencia_fkey; Type: FK CONSTRAINT; Schema: facturacion; Owner: -
--

ALTER TABLE ONLY facturacion.factura
    ADD CONSTRAINT factura_num_referencia_fkey FOREIGN KEY (num_referencia) REFERENCES pagos.pago(num_referencia) ON UPDATE CASCADE;


--
-- Name: producto_administra producto_administra_correo_administrador_fkey; Type: FK CONSTRAINT; Schema: inventario; Owner: -
--

ALTER TABLE ONLY inventario.producto_administra
    ADD CONSTRAINT producto_administra_correo_administrador_fkey FOREIGN KEY (correo_administrador) REFERENCES admin.administrador(correo_usuario) ON UPDATE CASCADE;


--
-- Name: producto_administra producto_administra_sku_fkey; Type: FK CONSTRAINT; Schema: inventario; Owner: -
--

ALTER TABLE ONLY inventario.producto_administra
    ADD CONSTRAINT producto_administra_sku_fkey FOREIGN KEY (sku) REFERENCES catalogo.producto(sku) ON UPDATE CASCADE;


--
-- Name: pago pago_confirmado_por_fkey; Type: FK CONSTRAINT; Schema: pagos; Owner: -
--

ALTER TABLE ONLY pagos.pago
    ADD CONSTRAINT pago_confirmado_por_fkey FOREIGN KEY (confirmado_por) REFERENCES admin.administrador(correo_usuario) ON UPDATE CASCADE;


--
-- Name: pago pago_correo_cliente_num_carrito_fkey; Type: FK CONSTRAINT; Schema: pagos; Owner: -
--

ALTER TABLE ONLY pagos.pago
    ADD CONSTRAINT pago_correo_cliente_num_carrito_fkey FOREIGN KEY (correo_cliente, num_carrito) REFERENCES pedidos.pedido(correo_cliente, num_carrito) ON UPDATE CASCADE;


--
-- Name: agrega agrega_correo_cliente_num_carrito_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.agrega
    ADD CONSTRAINT agrega_correo_cliente_num_carrito_fkey FOREIGN KEY (correo_cliente, num_carrito) REFERENCES pedidos.carrito(correo_cliente, num_carrito) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: agrega agrega_sku_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.agrega
    ADD CONSTRAINT agrega_sku_fkey FOREIGN KEY (sku) REFERENCES catalogo.producto(sku) ON UPDATE CASCADE;


--
-- Name: carrito carrito_correo_cliente_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.carrito
    ADD CONSTRAINT carrito_correo_cliente_fkey FOREIGN KEY (correo_cliente) REFERENCES clientes.cliente(correo_usuario) ON UPDATE CASCADE;


--
-- Name: historial_estado historial_estado_correo_cliente_num_carrito_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.historial_estado
    ADD CONSTRAINT historial_estado_correo_cliente_num_carrito_fkey FOREIGN KEY (correo_cliente, num_carrito) REFERENCES pedidos.pedido(correo_cliente, num_carrito) ON UPDATE CASCADE;


--
-- Name: pedido pedido_codigo_oferta_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.pedido
    ADD CONSTRAINT pedido_codigo_oferta_fkey FOREIGN KEY (codigo_oferta) REFERENCES pedidos.oferta(codigo_oferta) ON UPDATE CASCADE;


--
-- Name: pedido pedido_correo_cliente_num_carrito_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.pedido
    ADD CONSTRAINT pedido_correo_cliente_num_carrito_fkey FOREIGN KEY (correo_cliente, num_carrito) REFERENCES pedidos.carrito(correo_cliente, num_carrito) ON UPDATE CASCADE;


--
-- Name: pedido pedido_creado_por_fkey; Type: FK CONSTRAINT; Schema: pedidos; Owner: -
--

ALTER TABLE ONLY pedidos.pedido
    ADD CONSTRAINT pedido_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES admin.administrador(correo_usuario) ON UPDATE CASCADE;


--
-- Name: recuperacion recuperacion_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: usuarios; Owner: -
--

ALTER TABLE ONLY usuarios.recuperacion
    ADD CONSTRAINT recuperacion_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES usuarios.usuario(correo) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sesion sesion_correo_usuario_fkey; Type: FK CONSTRAINT; Schema: usuarios; Owner: -
--

ALTER TABLE ONLY usuarios.sesion
    ADD CONSTRAINT sesion_correo_usuario_fkey FOREIGN KEY (correo_usuario) REFERENCES usuarios.usuario(correo) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


