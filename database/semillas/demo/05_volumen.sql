-- Datos de prueba con volumen para los reportes del Sprint 3 (SCRUM-173).
-- SOLO para desarrollo local. Montos en dólares.
--
--   30 clientes   cliente01@correo.test … cliente30@correo.test / Cliente123!
--   200 pedidos   del 1 de septiembre al 28 de noviembre de 2026, más en
--                 noviembre que en septiembre (tendencia del reporte 4), de 1
--                 a 4 líneas, con productos de todas las familias y de todos
--                 los canales (la mayoría web; los manuales los registra el
--                 propietario o el empleado, y algunos van a la cuenta
--                 «Venta sin cuenta»).
--
-- Determinista (setseed) e idempotente: si ya existe cliente01, no hace nada.
--
-- Precios: la fórmula del motor de precios con los valores de ese momento,
-- round(item × (1 + importación/100) × (1 + margen/100), 2). Los datos de la
-- venta de cada línea los guarda el trigger de la 024 al crear el pedido.
--
-- Estados con su historial: la mayoría finalizado, cerca de un 10 % cancelado,
-- algunos en disputa; los más recientes, colocado, procesado o en tránsito.
-- Ningún cambio queda después del 29/11/2026 a las 09:00.
--
-- Inventario: cada pedido deja su salida (venta en línea o venta externa) y
-- cada cancelado su reposición. Un ingreso el 31/08 por lo vendido compensa
-- esas salidas, así el stock de 02_catalogo.sql y sus alertas no cambian.
--
-- Casos de integridad histórica (PDF del Sprint 3):
--   1. PKM-003, producto nuevo con ventas en septiembre y octubre, queda
--      eliminado el 3 de noviembre;
--   2. ANI-002, con ventas hasta el 9 de noviembre, queda descontinuado el 10;
--   3. «Funko Pop» sube su margen de 40 % a 45 % el 15 de octubre: los
--      pedidos se insertan en orden de fecha, así el trigger guarda el margen
--      de cada lado del cambio.
-- Los tres cambios y algunas ediciones de pedidos quedan en la bitácora.

DO $$
DECLARE
    c_admin     CONSTANT text := 'admin@dchobbies.test';
    c_empleado  CONSTANT text := 'empleado@dchobbies.test';
    c_sin_cuenta CONSTANT text := 'venta.sin.cuenta@dchobbies.local';
    c_corte     CONSTANT timestamptz := TIMESTAMPTZ '2026-11-29 09:00-06';
    c_cambio_funko CONSTANT timestamptz := TIMESTAMPTZ '2026-10-15 09:00-06';

    v_nombres text[] := ARRAY[
        'Andrea Mora', 'Bruno Vargas', 'Carla Jiménez', 'Diego Rojas', 'Elena Castro',
        'Fabián Solano', 'Gabriela Chaves', 'Hugo Araya', 'Irene Quesada', 'Javier Brenes',
        'Karla Salas', 'Luis Calderón', 'Mariana Ulate', 'Nicolás Porras', 'Olga Herrera',
        'Pablo Cordero', 'Raquel Méndez', 'Sergio Navarro', 'Tatiana Arias', 'Ulises Campos',
        'Valeria Montero', 'Walter Segura', 'Ximena Fallas', 'Yuri Alfaro', 'Zoe Barrantes',
        'Adrián León', 'Beatriz Soto', 'César Murillo', 'Daniela Pacheco', 'Esteban Villalobos'];

    v_pedido      record;
    v_cliente     text;
    v_canal       text;
    v_creado_por  text;
    v_num         integer;
    v_skus        text[];
    v_sku         text;
    v_cantidad    integer;
    v_precio      numeric(12,2);
    v_tasa        numeric(5,2);
    v_total       numeric(12,2);
    v_modalidad   text;
    v_envio       numeric(12,2);
    v_provincia   text;
    v_canton      text;
    v_distrito    text;
    v_exacta      text;
    v_suerte      double precision;
    v_destinatario text;
    v_telefono    text;

    v_t_procesado  timestamptz;
    v_t_transito   timestamptz;
    v_t_final      timestamptz;
    v_t_cancelado  timestamptz;
    v_t_disputa    timestamptz;
    v_destino_estado text;      -- finalizado, cancelado o en_disputa
    v_estado_final text;

    v_metodo      text;
    v_referencia  text;
    v_funko_cambiado boolean := false;
    i integer;
BEGIN
    IF EXISTS (SELECT 1 FROM usuarios.usuario WHERE correo = 'cliente01@correo.test') THEN
        RETURN;
    END IF;

    PERFORM setseed(0.21);

    -- Los dos productos nuevos de los casos de integridad. ANI-002 queda con
    -- 1 unidad; PKM-003 se vende completo antes de eliminarse.
    INSERT INTO catalogo.producto (sku, nombre, categoria, item, contrapedido, stock, proveedor, descripcion) VALUES
        ('PKM-003', 'Pokémon TCG — Lata de colección Charizard', 'Juegos de cartas (TCG)', 22.00, false, 0,
         'Distribuidora TCG', 'Edición de temporada. Se eliminó después de venderse (integridad histórica).'),
        ('ANI-002', 'Figura Nendoroid Naruto Uzumaki',           'Coleccionables',          48.00, false, 1,
         'Importadora Pop',   'El proveedor dejó de traerla: quedó descontinuada (integridad histórica).');

    -- 30 clientes. bcrypt con costo 6 para que db:reset no tarde.
    FOR i IN 1..30 LOOP
        INSERT INTO usuarios.usuario (correo, contrasena, nombre)
        VALUES (format('cliente%s@correo.test', lpad(i::text, 2, '0')),
                crypt('Cliente123!', gen_salt('bf', 6)), v_nombres[i]);
        INSERT INTO clientes.cliente (correo_usuario, cedula, provincia, canton, distrito, direccion_exacta,
                                      fecha_aceptacion_terminos)
        VALUES (format('cliente%s@correo.test', lpad(i::text, 2, '0')),
                format('%s-0%s-0%s', 1 + i % 7, lpad((100 + i)::text, 3, '0'), lpad((200 + i)::text, 3, '0')),
                (ARRAY['Heredia', 'San José', 'Cartago', 'Alajuela', 'San José', 'Guanacaste'])[1 + i % 6],
                (ARRAY['Heredia', 'Escazú', 'Cartago', 'Alajuela', 'Curridabat', 'Liberia'])[1 + i % 6],
                (ARRAY['Heredia', 'San Rafael', 'Oriental', 'La Garita', 'Granadilla', 'Liberia'])[1 + i % 6],
                (ARRAY['Del parque central 100 m sur', 'Frente al Centro Comercial Multiplaza',
                       'De la Basílica 300 m este', 'Del Zoo Ave 500 m oeste',
                       'Condominio Las Flores, casa 12', 'Barrio Los Ángeles, casa esquinera'])[1 + i % 6],
                TIMESTAMPTZ '2026-08-20 10:00-06' + (i * INTERVAL '6 hours'));
        INSERT INTO clientes.cliente_telefono (correo_usuario, telefono)
        VALUES (format('cliente%s@correo.test', lpad(i::text, 2, '0')), format('8%s-%s', lpad(i::text, 3, '0'), lpad((1000 + i * 37)::text, 4, '0')));
    END LOOP;

    -- Las 200 fechas: 45 en septiembre, 65 en octubre y 90 en noviembre (hasta
    -- el 28), un día al azar del mes y una hora entre las 8:00 y las 21:00
    CREATE TEMP TABLE vol_fecha ON COMMIT DROP AS
    SELECT row_number() OVER (ORDER BY f) AS n, f AS fecha
      FROM (SELECT m.inicio + floor(random() * m.dias) * INTERVAL '1 day' + random() * INTERVAL '13 hours'
              FROM (VALUES (TIMESTAMPTZ '2026-09-01 08:00-06', 30, 45),
                           (TIMESTAMPTZ '2026-10-01 08:00-06', 31, 65),
                           (TIMESTAMPTZ '2026-11-01 08:00-06', 28, 90)) AS m(inicio, dias, pedidos)
             CROSS JOIN LATERAL generate_series(1, m.pedidos)) AS t(f);

    -- Unidades netas que salieron por producto, para el ingreso compensatorio
    CREATE TEMP TABLE vol_salida (sku text PRIMARY KEY, unidades integer NOT NULL) ON COMMIT DROP;
    -- Los pedidos que crea esta semilla, para contar las compras de cada cliente
    CREATE TEMP TABLE vol_pedido (correo_cliente text NOT NULL, num_carrito integer NOT NULL) ON COMMIT DROP;

    FOR v_pedido IN SELECT n, date_trunc('second', fecha) AS fecha FROM vol_fecha ORDER BY n LOOP

        -- Caso 3: el margen de Funko Pop cambia a mitad del período
        IF NOT v_funko_cambiado AND v_pedido.fecha >= c_cambio_funko THEN
            UPDATE catalogo.familia SET margen_ganancia = 45 WHERE nombre = 'Funko Pop';
            INSERT INTO admin.bitacora (correo_usuario, fecha, evento, entidad, entidad_id, valor_anterior, valor_nuevo)
            VALUES (c_admin, c_cambio_funko, 'parametro_modificado', 'familia', 'Funko Pop',
                    '{"porcentajeImportacion": 15, "margenGanancia": 40}',
                    '{"porcentajeImportacion": 15, "margenGanancia": 45}');
            v_funko_cambiado := true;
        END IF;

        -- Canal y cliente
        v_suerte := random();
        v_canal := CASE WHEN v_suerte < 0.70 THEN 'web'
                        WHEN v_suerte < 0.80 THEN 'whatsapp'
                        WHEN v_suerte < 0.87 THEN 'facebook'
                        WHEN v_suerte < 0.92 THEN 'telefono'
                        ELSE 'presencial' END;
        v_creado_por := CASE WHEN v_canal = 'web' THEN NULL
                             WHEN random() < 0.5 THEN c_admin ELSE c_empleado END;
        v_destinatario := NULL;
        v_telefono := NULL;
        IF v_canal <> 'web' AND random() < 0.25 THEN
            v_cliente := c_sin_cuenta;
            v_destinatario := (ARRAY['Mario Solís', 'Ana Ruiz', 'Pedro Gómez', 'Laura Vega', 'José Mena'])[1 + floor(random() * 5)::int];
            v_telefono := format('7%s-%s', lpad(floor(random() * 1000)::text, 3, '0'), lpad(floor(random() * 10000)::text, 4, '0'));
        ELSE
            v_cliente := format('cliente%s@correo.test', lpad((1 + floor(random() * 30))::int::text, 2, '0'));
        END IF;

        v_num := (SELECT coalesce(max(num_carrito), 0) + 1 FROM pedidos.carrito WHERE correo_cliente = v_cliente);

        -- Entrega
        IF v_canal = 'presencial' THEN
            v_modalidad := 'entrega_personal';
        ELSE
            v_modalidad := (ARRAY['mensajero', 'uber_flash', 'correos_cr', 'correos_cr', 'entrega_personal'])[1 + floor(random() * 5)::int];
        END IF;
        v_envio := (SELECT monto FROM pedidos.tarifa_envio WHERE modalidad = v_modalidad);
        -- La de la cuenta del cliente; quien no tiene una recibe en San José centro
        v_provincia := NULL; v_canton := NULL; v_distrito := NULL; v_exacta := NULL;
        IF v_modalidad <> 'entrega_personal' THEN
            SELECT coalesce(c.provincia, 'San José'), coalesce(c.canton, 'San José'),
                   coalesce(c.distrito, 'Catedral'), coalesce(c.direccion_exacta, 'Avenida Central, frente al Banco Central')
              INTO v_provincia, v_canton, v_distrito, v_exacta
              FROM clientes.cliente c WHERE c.correo_usuario = v_cliente;
        END IF;

        -- Líneas: de 1 a 4 productos distintos que se podían vender ese día.
        -- FUN-003 no se vende (sin stock ni contrapedido); PKM-003 solo hasta
        -- octubre y ANI-002 hasta el 9 de noviembre.
        v_skus := ARRAY(
            SELECT p.sku FROM catalogo.producto p
             WHERE p.estado = 'activo'
               AND p.sku <> 'FUN-003'
               AND p.sku NOT LIKE 'PRB-%'
               AND (p.sku <> 'PKM-003' OR v_pedido.fecha < TIMESTAMPTZ '2026-11-01 00:00-06')
               AND (p.sku <> 'ANI-002' OR v_pedido.fecha < TIMESTAMPTZ '2026-11-10 00:00-06')
             ORDER BY random()
             LIMIT 1 + floor(random() * 4)::int);

        INSERT INTO pedidos.carrito (correo_cliente, num_carrito, estado_carrito, fecha_creacion, fecha_cierre)
        VALUES (v_cliente, v_num, 'convertido', v_pedido.fecha - INTERVAL '20 minutes', v_pedido.fecha);

        v_total := 0;
        FOREACH v_sku IN ARRAY v_skus LOOP
            v_cantidad := 1 + floor(random() * 3)::int;
            SELECT round(p.item * (1 + coalesce(p.importacion, f.importacion) / 100)
                                * (1 + coalesce(p.margen_ganancia, f.margen_ganancia) / 100), 2),
                   p.tasa_impuesto
              INTO v_precio, v_tasa
              FROM catalogo.producto p JOIN catalogo.familia f ON f.nombre = p.categoria
             WHERE p.sku = v_sku;

            INSERT INTO pedidos.agrega (correo_cliente, num_carrito, sku, cantidad_solicitada,
                                        precio_unitario, tasa_impuesto_aplicada)
            VALUES (v_cliente, v_num, v_sku, v_cantidad, v_precio, v_tasa);

            -- Total como lo cobra el servidor: cada línea con impuesto, redondeada
            v_total := v_total + round(v_precio * (1 + v_tasa / 100), 2) * v_cantidad;
        END LOOP;
        v_total := v_total + v_envio;

        -- El pedido nace aquí: el trigger de la 024 guarda los datos de la venta
        INSERT INTO pedidos.pedido (correo_cliente, num_carrito, fecha_pedido_realizado, modalidad_entrega,
                                    provincia, canton, distrito, direccion_exacta, costo_entrega, canal, creado_por,
                                    nombre_destinatario, telefono_destinatario)
        VALUES (v_cliente, v_num, v_pedido.fecha, v_modalidad, v_provincia, v_canton, v_distrito, v_exacta, v_envio, v_canal, v_creado_por,
                v_destinatario, v_telefono);
        INSERT INTO vol_pedido VALUES (v_cliente, v_num);

        -- Historial del estado
        v_suerte := random();
        v_destino_estado := CASE WHEN v_suerte < 0.10 THEN 'cancelado'
                                 WHEN v_suerte < 0.14 THEN 'en_disputa'
                                 ELSE 'finalizado' END;
        IF v_canal = 'presencial' THEN
            v_t_procesado := NULL;
            v_t_transito  := NULL;
            v_t_final     := v_pedido.fecha + INTERVAL '5 minutes';
            v_destino_estado := 'finalizado';
        ELSE
            v_t_procesado := v_pedido.fecha + (2 + random() * 18) * INTERVAL '1 hour';
            v_t_transito  := v_t_procesado + (8 + random() * 22) * INTERVAL '1 hour';
            v_t_final     := v_t_transito + (1 + random() * 2) * INTERVAL '1 day';
        END IF;
        v_t_cancelado := v_pedido.fecha + (1 + random() * 23) * INTERVAL '1 hour';
        v_t_disputa   := v_t_transito + INTERVAL '2 days';

        INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado, fecha)
        VALUES (v_cliente, v_num, 'colocado', v_pedido.fecha);
        v_estado_final := 'colocado';

        IF v_destino_estado = 'cancelado' AND v_t_cancelado <= c_corte THEN
            INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado, fecha)
            VALUES (v_cliente, v_num, 'cancelado', v_t_cancelado);
            v_estado_final := 'cancelado';
        ELSE
            IF v_t_procesado IS NOT NULL AND v_t_procesado <= c_corte THEN
                INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado, fecha)
                VALUES (v_cliente, v_num, 'procesado', v_t_procesado);
                v_estado_final := 'procesado';
            END IF;
            IF v_t_transito IS NOT NULL AND v_t_transito <= c_corte THEN
                INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado, fecha)
                VALUES (v_cliente, v_num, 'en_transito', v_t_transito);
                v_estado_final := 'en_transito';
            END IF;
            IF v_destino_estado = 'en_disputa' AND v_t_disputa <= c_corte THEN
                INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado, fecha)
                VALUES (v_cliente, v_num, 'en_disputa', v_t_disputa);
                v_estado_final := 'en_disputa';
            ELSIF v_destino_estado = 'finalizado' AND v_t_final <= c_corte
                  AND (v_t_transito IS NULL OR v_estado_final = 'en_transito') THEN
                INSERT INTO pedidos.historial_estado (correo_cliente, num_carrito, estado, fecha)
                VALUES (v_cliente, v_num, 'finalizado', v_t_final);
                v_estado_final := 'finalizado';
                UPDATE pedidos.pedido SET fecha_entrega = v_t_final
                 WHERE correo_cliente = v_cliente AND num_carrito = v_num;
            END IF;
        END IF;

        -- Pago (028: quien confirma y cuándo van juntos; un rechazo de un
        -- administrador lleva motivo; la pasarela rechaza sin ninguno de los dos)
        v_referencia := 'VOL-' || lpad(v_pedido.n::text, 4, '0');
        v_suerte := random();
        IF v_canal = 'web' THEN
            v_metodo := CASE WHEN v_suerte < 0.65 THEN 'tarjeta'
                             WHEN v_suerte < 0.85 THEN 'sinpe_movil'
                             ELSE 'contra_entrega' END;
        ELSIF v_canal = 'presencial' THEN
            v_metodo := CASE WHEN v_suerte < 0.6 THEN 'efectivo' ELSE 'datafono' END;
        ELSE
            v_metodo := CASE WHEN v_suerte < 0.6 THEN 'sinpe_movil' ELSE 'efectivo' END;
        END IF;

        IF v_estado_final = 'cancelado' THEN
            IF v_metodo = 'tarjeta' THEN
                INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito)
                VALUES (v_referencia, v_pedido.fecha, v_total, 'tarjeta', 'rechazado', v_cliente, v_num);
            ELSE
                INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito,
                                        num_comprobante, confirmado_por, fecha_confirmacion, motivo_rechazo)
                VALUES (v_referencia, v_pedido.fecha, v_total, v_metodo, 'rechazado', v_cliente, v_num,
                        CASE WHEN v_metodo = 'sinpe_movil' THEN lpad((v_pedido.n * 7919)::text, 8, '0') END,
                        c_admin, v_t_cancelado, 'El pedido se canceló antes de recibir el pago');
            END IF;
        ELSIF v_metodo = 'tarjeta' THEN
            INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito)
            VALUES (v_referencia, v_pedido.fecha, v_total, 'tarjeta', 'aprobado', v_cliente, v_num);
        ELSIF v_metodo = 'sinpe_movil' THEN
            -- SINPE: el administrador lo confirma una hora después, si ya pasó
            INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito,
                                    num_comprobante, confirmado_por, fecha_confirmacion)
            SELECT v_referencia, v_pedido.fecha, v_total, 'sinpe_movil',
                   CASE WHEN listo THEN 'aprobado' ELSE 'pendiente' END, v_cliente, v_num,
                   lpad((v_pedido.n * 7919)::text, 8, '0'),
                   CASE WHEN listo THEN coalesce(v_creado_por, c_admin) END,
                   CASE WHEN listo THEN v_pedido.fecha + INTERVAL '1 hour' END
              FROM (SELECT v_pedido.fecha + INTERVAL '1 hour' <= c_corte AS listo) t;
        ELSIF v_metodo = 'contra_entrega' THEN
            -- Contra entrega: «Pago recibido» al entregar; mientras tanto, pendiente
            IF v_estado_final = 'finalizado' THEN
                INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito,
                                        confirmado_por, fecha_confirmacion)
                VALUES (v_referencia, v_pedido.fecha, v_total, 'contra_entrega', 'aprobado', v_cliente, v_num,
                        c_admin, v_t_final);
            ELSE
                INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito)
                VALUES ('LOCAL-' || md5('volumen-' || v_pedido.n)::uuid, v_pedido.fecha, v_total,
                        'contra_entrega', 'pendiente', v_cliente, v_num);
            END IF;
        ELSE
            -- Efectivo o datáfono en una venta manual: aprobado al registrarse
            INSERT INTO pagos.pago (num_referencia, fecha, monto, metodo_pago, estado_pago, correo_cliente, num_carrito)
            VALUES (v_referencia, v_pedido.fecha, v_total, v_metodo, 'aprobado', v_cliente, v_num);
        END IF;

        -- Inventario: la salida de cada línea y, si se canceló, su reposición
        INSERT INTO inventario.producto_administra (sku, correo_administrador, fecha, cantidad, tipo)
        SELECT a.sku, v_creado_por, v_pedido.fecha + (row_number() OVER (ORDER BY a.sku)) * INTERVAL '1 second',
               -a.cantidad_solicitada,
               CASE WHEN v_canal = 'web' THEN 'venta_en_linea' ELSE 'venta_externa' END
          FROM pedidos.agrega a
         WHERE a.correo_cliente = v_cliente AND a.num_carrito = v_num;

        IF v_estado_final = 'cancelado' THEN
            INSERT INTO inventario.producto_administra (sku, correo_administrador, fecha, cantidad, tipo)
            SELECT a.sku, c_admin, v_t_cancelado + (row_number() OVER (ORDER BY a.sku)) * INTERVAL '1 second',
                   a.cantidad_solicitada, 'reposicion'
              FROM pedidos.agrega a
             WHERE a.correo_cliente = v_cliente AND a.num_carrito = v_num;
        ELSE
            INSERT INTO vol_salida (sku, unidades)
            SELECT a.sku, a.cantidad_solicitada FROM pedidos.agrega a
             WHERE a.correo_cliente = v_cliente AND a.num_carrito = v_num
            ON CONFLICT (sku) DO UPDATE SET unidades = vol_salida.unidades + EXCLUDED.unidades;
        END IF;

        -- Algunos pedidos editados por un administrador (reporte 10): tenían
        -- una unidad más de su primera línea
        IF v_pedido.n % 25 = 7 AND v_estado_final <> 'cancelado' THEN
            INSERT INTO admin.bitacora (correo_usuario, fecha, evento, entidad, entidad_id, valor_anterior, valor_nuevo)
            SELECT coalesce(v_creado_por, c_empleado), v_pedido.fecha + INTERVAL '40 minutes', 'pedido_modificado',
                   'pedido', v_cliente || '/' || v_num,
                   jsonb_build_object('sku', a.sku, 'cantidad', a.cantidad_solicitada + 1, 'precioUnitario', a.precio_unitario),
                   jsonb_build_object('sku', a.sku, 'cantidad', a.cantidad_solicitada, 'precioUnitario', a.precio_unitario)
              FROM pedidos.agrega a
             WHERE a.correo_cliente = v_cliente AND a.num_carrito = v_num
             ORDER BY a.sku
             LIMIT 1;
        END IF;
    END LOOP;

    -- Casos 1 y 2: el producto con ventas queda eliminado y el otro descontinuado
    UPDATE catalogo.producto SET estado = 'eliminado'     WHERE sku = 'PKM-003';
    UPDATE catalogo.producto SET estado = 'descontinuado' WHERE sku = 'ANI-002';
    INSERT INTO admin.bitacora (correo_usuario, fecha, evento, entidad, entidad_id, valor_anterior, valor_nuevo) VALUES
        (c_admin, TIMESTAMPTZ '2026-11-03 10:00-06', 'estado_producto_cambiado', 'producto', 'PKM-003',
         '{"estado": "activo"}', '{"estado": "eliminado"}'),
        (c_admin, TIMESTAMPTZ '2026-11-10 10:00-06', 'estado_producto_cambiado', 'producto', 'ANI-002',
         '{"estado": "activo"}', '{"estado": "descontinuado"}');

    -- Ingreso del 31/08 por lo que se vendió (y la unidad que le queda a
    -- ANI-002), al costo del producto; PKM-001 al de su primera compra ($3,60)
    INSERT INTO inventario.producto_administra (sku, correo_administrador, fecha, cantidad, tipo, costo_unitario)
    SELECT s.sku, c_admin, TIMESTAMPTZ '2026-08-31 09:00-06',
           s.unidades + CASE WHEN s.sku = 'ANI-002' THEN 1 ELSE 0 END, 'ingreso',
           CASE WHEN s.sku = 'PKM-001' THEN 3.60 ELSE p.item END
      FROM vol_salida s JOIN catalogo.producto p ON p.sku = s.sku;

    -- Facturas de los pagos aprobados
    INSERT INTO facturacion.factura (num_factura, fecha_emision, num_referencia)
    SELECT 'FAC-' || num_referencia, coalesce(fecha_confirmacion, fecha) + INTERVAL '1 minute', num_referencia
      FROM pagos.pago
     WHERE estado_pago = 'aprobado' AND num_referencia LIKE 'VOL-%';

    -- Cada pedido confirmado suma una compra (RF-34)
    UPDATE clientes.cliente c
       SET num_compras = c.num_compras + n.pedidos
      FROM (SELECT correo_cliente, count(*) AS pedidos FROM vol_pedido GROUP BY correo_cliente) n
     WHERE c.correo_usuario = n.correo_cliente;
END;
$$;
