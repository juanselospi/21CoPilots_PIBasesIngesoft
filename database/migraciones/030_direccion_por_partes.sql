-- =====================================================================
-- 030 — dirección por partes: provincia, cantón, distrito y dirección exacta
-- Historia/tarea: SCRUM-XX
-- Justificación: modelo-datos.md § 4, C-35
-- =====================================================================

-- La dirección del cliente y la de entrega del pedido eran un solo texto.
-- Ahora se guardan en cuatro partes, como se escriben en Costa Rica: la
-- provincia (una de las 7), el cantón, el distrito y la dirección exacta
-- (las señas). La columna de texto pasa a ser la dirección exacta, así que
-- las direcciones anteriores se conservan completas ahí, sin provincia,
-- cantón ni distrito: no se pueden separar con seguridad.
--
-- Regla de las dos tablas: las cuatro partes llenas, o solo la dirección
-- exacta (una dirección anterior a esta migración), o ninguna.

ALTER TABLE clientes.cliente RENAME COLUMN direccion TO direccion_exacta;
ALTER TABLE pedidos.pedido   RENAME COLUMN direccion TO direccion_exacta;

ALTER TABLE clientes.cliente
    ADD COLUMN provincia VARCHAR(10),
    ADD COLUMN canton    VARCHAR(60),
    ADD COLUMN distrito  VARCHAR(60),
    ADD CONSTRAINT ck_cliente_provincia
        CHECK (provincia IN ('San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón')),
    ADD CONSTRAINT ck_cliente_direccion_por_partes
        CHECK ((provincia IS NULL AND canton IS NULL AND distrito IS NULL)
               OR (provincia IS NOT NULL
                   AND coalesce(btrim(canton), '') <> ''
                   AND coalesce(btrim(distrito), '') <> ''
                   AND coalesce(btrim(direccion_exacta), '') <> ''));

ALTER TABLE pedidos.pedido
    ADD COLUMN provincia VARCHAR(10),
    ADD COLUMN canton    VARCHAR(60),
    ADD COLUMN distrito  VARCHAR(60),
    ADD CONSTRAINT ck_pedido_provincia
        CHECK (provincia IN ('San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón')),
    ADD CONSTRAINT ck_pedido_direccion_por_partes
        CHECK ((provincia IS NULL AND canton IS NULL AND distrito IS NULL)
               OR (provincia IS NOT NULL
                   AND coalesce(btrim(canton), '') <> ''
                   AND coalesce(btrim(distrito), '') <> ''
                   AND coalesce(btrim(direccion_exacta), '') <> ''));
