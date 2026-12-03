-- Dirección por partes: provincia, cantón, distrito y dirección exacta (030, C-35)

-- Cliente
SELECT pg_temp.debe_funcionar('Un cliente guarda su dirección con las cuatro partes',
    format($$UPDATE clientes.cliente
                SET provincia = 'San José', canton = 'Montes de Oca', distrito = 'San Pedro',
                    direccion_exacta = 'Del parque 200 m norte'
              WHERE correo_usuario = %L$$, pg_temp.cliente_prueba()));

SELECT pg_temp.debe_fallar('La provincia tiene que ser una de las 7',
    format($$UPDATE clientes.cliente SET provincia = 'Panamá' WHERE correo_usuario = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_fallar('Con provincia, el cantón no puede faltar',
    format($$UPDATE clientes.cliente SET canton = NULL WHERE correo_usuario = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_fallar('Con provincia, el distrito no puede quedar en blanco',
    format($$UPDATE clientes.cliente SET distrito = '  ' WHERE correo_usuario = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_fallar('Con provincia, la dirección exacta no puede faltar',
    format($$UPDATE clientes.cliente SET direccion_exacta = NULL WHERE correo_usuario = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_funcionar('Una dirección anterior a la 030 queda solo como dirección exacta',
    format($$UPDATE clientes.cliente
                SET provincia = NULL, canton = NULL, distrito = NULL,
                    direccion_exacta = 'San Pedro, Montes de Oca, San José'
              WHERE correo_usuario = %L$$, pg_temp.cliente_prueba()));

SELECT pg_temp.debe_fallar('Sin provincia no se guarda solo el cantón',
    format($$UPDATE clientes.cliente SET canton = 'Montes de Oca' WHERE correo_usuario = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_funcionar('El cliente puede no tener dirección',
    format($$UPDATE clientes.cliente SET direccion_exacta = NULL WHERE correo_usuario = %L$$,
           pg_temp.cliente_prueba()));

-- Pedido
SELECT pg_temp.debe_funcionar('Se crea un pedido de prueba',
    $$SELECT pg_temp.pedido_prueba()$$);

SELECT pg_temp.debe_funcionar('Un pedido guarda la dirección de entrega con las cuatro partes',
    format($$UPDATE pedidos.pedido
                SET provincia = 'Limón', canton = 'Pococí', distrito = 'Guápiles',
                    direccion_exacta = 'Frente a la escuela'
              WHERE correo_cliente = %L$$, pg_temp.cliente_prueba()));

SELECT pg_temp.debe_fallar('En el pedido, la provincia tiene que ser una de las 7',
    format($$UPDATE pedidos.pedido SET provincia = 'limon' WHERE correo_cliente = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_fallar('En el pedido, con provincia el distrito no puede faltar',
    format($$UPDATE pedidos.pedido SET distrito = NULL WHERE correo_cliente = %L$$,
           pg_temp.cliente_prueba()), '23514');

SELECT pg_temp.debe_funcionar('Un pedido sin envío no lleva dirección',
    format($$UPDATE pedidos.pedido
                SET provincia = NULL, canton = NULL, distrito = NULL, direccion_exacta = NULL
              WHERE correo_cliente = %L$$, pg_temp.cliente_prueba()));
