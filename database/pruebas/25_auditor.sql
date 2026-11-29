-- Perfil de auditor (027, C-33)

INSERT INTO usuarios.usuario (correo, contrasena, nombre) VALUES
    ('auditor.prueba@prueba.test',  'x', 'Auditor de prueba'),
    ('auditor.dos@prueba.test',     'x', 'Otro auditor'),
    ('auditor.solo@prueba.test',    'x', 'Usuario sin perfil');
SELECT pg_temp.producto_prueba('PRB-AUD', 5);

SELECT pg_temp.debe_funcionar('Un administrador crea un auditor',
    $$INSERT INTO admin.auditor (correo_usuario, creado_por)
      VALUES ('auditor.prueba@prueba.test', pg_temp.admin_prueba())$$);

SELECT pg_temp.debe_cumplirse('El auditor queda activo por defecto',
    (SELECT activo FROM admin.auditor WHERE correo_usuario = 'auditor.prueba@prueba.test'));

SELECT pg_temp.debe_funcionar('Puede haber varios auditores',
    $$INSERT INTO admin.auditor (correo_usuario, creado_por)
      VALUES ('auditor.dos@prueba.test', pg_temp.admin_prueba())$$);

SELECT pg_temp.debe_fallar('Un auditor no puede registrar un movimiento de inventario',
    $$INSERT INTO inventario.producto_administra (sku, correo_administrador, cantidad, tipo, costo_unitario)
      VALUES ('PRB-AUD', 'auditor.prueba@prueba.test', 1, 'ingreso', 10)$$, '23503');

SELECT pg_temp.debe_fallar('Un auditor no puede tener carrito',
    $$INSERT INTO pedidos.carrito (correo_cliente, num_carrito)
      VALUES ('auditor.prueba@prueba.test', 1)$$, '23503');

SELECT pg_temp.debe_fallar('Un auditor no puede ser también administrador',
    $$INSERT INTO admin.administrador (correo_usuario, creado_por)
      VALUES ('auditor.prueba@prueba.test', pg_temp.admin_prueba())$$, '23514');

SELECT pg_temp.debe_fallar('Un auditor no puede ser también cliente',
    $$INSERT INTO clientes.cliente (correo_usuario, cedula)
      VALUES ('auditor.prueba@prueba.test', '9-0000-0001')$$, '23514');

SELECT pg_temp.debe_fallar('Un administrador no puede ser auditor',
    $$INSERT INTO admin.auditor (correo_usuario, creado_por)
      VALUES (pg_temp.admin_prueba(), pg_temp.admin_prueba())$$, '23514');

SELECT pg_temp.debe_fallar('Un cliente no puede ser auditor',
    $$INSERT INTO admin.auditor (correo_usuario, creado_por)
      VALUES (pg_temp.cliente_prueba(), pg_temp.admin_prueba())$$, '23514');

SELECT pg_temp.debe_fallar('El auditor necesita quien lo creó',
    $$INSERT INTO admin.auditor (correo_usuario) VALUES ('auditor.solo@prueba.test')$$, '23502');

SELECT pg_temp.debe_fallar('Quien crea al auditor tiene que ser un administrador',
    $$INSERT INTO admin.auditor (correo_usuario, creado_por)
      VALUES ('auditor.solo@prueba.test', pg_temp.cliente_prueba())$$, '23503');

SELECT pg_temp.debe_funcionar('Una cuenta de auditor se desactiva',
    $$UPDATE admin.auditor SET activo = false WHERE correo_usuario = 'auditor.dos@prueba.test'$$);

SELECT pg_temp.debe_funcionar('Si el auditor cambia de correo, su perfil lo sigue',
    $$UPDATE usuarios.usuario SET correo = 'auditor.nuevo@prueba.test'
      WHERE correo = 'auditor.prueba@prueba.test'$$);

SELECT pg_temp.debe_cumplirse('El perfil queda con el correo nuevo',
    EXISTS (SELECT 1 FROM admin.auditor WHERE correo_usuario = 'auditor.nuevo@prueba.test'));

SELECT pg_temp.debe_funcionar('La especialización administrador–cliente sigue traslapada (C-23)',
    $$INSERT INTO clientes.cliente (correo_usuario, cedula) VALUES (pg_temp.admin_prueba(), '9-0000-0002')$$);
