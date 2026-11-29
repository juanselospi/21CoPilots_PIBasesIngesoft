-- Bitácora de auditoría (015, C-20; 026, C-32)

SELECT pg_temp.debe_funcionar('El servidor registra un cambio con valor anterior y nuevo (RF-52)',
    $$INSERT INTO admin.bitacora (correo_usuario, evento, entidad, entidad_id,
                                  valor_anterior, valor_nuevo)
      VALUES (pg_temp.admin_prueba(), 'parametro_modificado', 'producto', 'PRB-BIT',
              '{"margen_ganancia": 30}', '{"margen_ganancia": 35}')$$);

SELECT pg_temp.debe_funcionar('Dos registros del mismo usuario en una transacción no chocan',
    $$INSERT INTO admin.bitacora (correo_usuario, evento)
      VALUES (pg_temp.cliente_prueba(), 'acceso_denegado'),
             (pg_temp.cliente_prueba(), 'acceso_denegado')$$);

SELECT pg_temp.debe_cumplirse('Cada registro toma su propia fecha',
    (SELECT count(DISTINCT fecha) = 2 FROM admin.bitacora
     WHERE correo_usuario = pg_temp.cliente_prueba()));

SELECT pg_temp.debe_cumplirse('Dos registros en la misma transacción tienen id distinto',
    (SELECT count(DISTINCT id) = 2 FROM admin.bitacora
     WHERE correo_usuario = pg_temp.cliente_prueba()));

SELECT pg_temp.debe_funcionar('Un intento con un correo que no existe se registra con correo_intentado',
    $$INSERT INTO admin.bitacora (correo_intentado, evento, valor_nuevo, ip)
      VALUES ('nadie@prueba.test', 'inicio_sesion_fallido', '{"motivo": "correo_sin_cuenta"}', '192.0.2.10')$$);

SELECT pg_temp.debe_cumplirse('El intento queda sin usuario, con su categoría y su IP',
    (SELECT correo_usuario IS NULL AND categoria = 'sesion' AND ip = '192.0.2.10'::inet
       FROM admin.bitacora WHERE correo_intentado = 'nadie@prueba.test'));

SELECT pg_temp.debe_fallar('No se pueden llenar los dos correos',
    $$INSERT INTO admin.bitacora (correo_usuario, correo_intentado, evento)
      VALUES (pg_temp.admin_prueba(), 'otro@prueba.test', 'inicio_sesion_fallido')$$, '23514');

SELECT pg_temp.debe_fallar('Un correo intentado en blanco se rechaza',
    $$INSERT INTO admin.bitacora (correo_intentado, evento) VALUES ('  ', 'inicio_sesion_fallido')$$, '23514');

SELECT pg_temp.debe_funcionar('Un evento sin usuario (la pasarela aprueba un pago) se registra',
    $$INSERT INTO admin.bitacora (evento, entidad, entidad_id) VALUES ('pago_aprobado', 'pago', 'PRB-REF-1')$$);

SELECT pg_temp.debe_cumplirse('La categoría se deduce de un evento conocido (pago_confirmado → pago)',
    admin.categoria_de_evento('pago_confirmado') = 'pago');

SELECT pg_temp.debe_cumplirse('Cada evento que publica hoy el servidor tiene su categoría',
    admin.categoria_de_evento('movimiento_registrado') = 'inventario'
    AND admin.categoria_de_evento('existencias_bajas') = 'inventario'
    AND admin.categoria_de_evento('pedido_confirmado') = 'pedido'
    AND admin.categoria_de_evento('estado_pedido_cambiado') = 'pedido'
    AND admin.categoria_de_evento('pedido_creado_manual') = 'pedido'
    AND admin.categoria_de_evento('estado_producto_cambiado') = 'catalogo'
    AND admin.categoria_de_evento('producto_eliminado') = 'catalogo'
    AND admin.categoria_de_evento('parametro_modificado') = 'catalogo'
    AND admin.categoria_de_evento('pago_rechazado') = 'pago'
    AND admin.categoria_de_evento('empleado_creado') = 'cuenta'
    AND admin.categoria_de_evento('estado_empleado_cambiado') = 'cuenta'
    AND admin.categoria_de_evento('acceso_denegado') = 'seguridad'
    AND admin.categoria_de_evento('reporte_exportado') = 'seguridad'
    AND admin.categoria_de_evento('auditor_creado') = 'cuenta'
    AND admin.categoria_de_evento('cierre_sesion') = 'sesion'
    AND admin.categoria_de_evento('cambio_contrasena') = 'sesion'
    AND admin.categoria_de_evento('recuperacion_solicitada') = 'sesion');

SELECT pg_temp.debe_cumplirse('El servidor inserta sin categoría y la base la llena',
    (SELECT bool_and(categoria = 'seguridad') FROM admin.bitacora
     WHERE correo_usuario = pg_temp.cliente_prueba()));

SELECT pg_temp.debe_funcionar('Un evento desconocido se registra igual',
    $$INSERT INTO admin.bitacora (correo_usuario, evento) VALUES (pg_temp.admin_prueba(), 'evento_nuevo_sin_categoria')$$);

SELECT pg_temp.debe_cumplirse('Un evento desconocido queda como otro',
    (SELECT categoria = 'otro' FROM admin.bitacora WHERE evento = 'evento_nuevo_sin_categoria'));

SELECT pg_temp.debe_fallar('Una categoría fuera de la lista se rechaza',
    $$INSERT INTO admin.bitacora (correo_usuario, evento, categoria)
      VALUES (pg_temp.admin_prueba(), 'acceso_denegado', 'ventas')$$, '23514');

SELECT pg_temp.debe_fallar('El id no lo pone quien inserta',
    $$INSERT INTO admin.bitacora (id, correo_usuario, evento)
      VALUES (1, pg_temp.admin_prueba(), 'acceso_denegado')$$, '428C9');

SELECT pg_temp.debe_fallar('Un usuario que no existe se rechaza',
    $$INSERT INTO admin.bitacora (correo_usuario, evento)
      VALUES ('nadie@prueba.test', 'acceso_denegado')$$, '23503');

SELECT pg_temp.debe_fallar('Un evento en blanco se rechaza',
    $$INSERT INTO admin.bitacora (correo_usuario, evento)
      VALUES (pg_temp.admin_prueba(), '  ')$$, '23514');

SELECT pg_temp.debe_fallar('Un registro de la bitácora no se edita',
    $$UPDATE admin.bitacora SET evento = 'otro'
      WHERE correo_usuario = pg_temp.admin_prueba()$$, '23001');

SELECT pg_temp.debe_fallar('Un registro de la bitácora no se borra',
    $$DELETE FROM admin.bitacora WHERE correo_usuario = pg_temp.admin_prueba()$$, '23001');

SELECT pg_temp.debe_fallar('No se borra un usuario que tiene registros en la bitácora',
    $$DELETE FROM usuarios.usuario WHERE correo = pg_temp.cliente_prueba()$$, '23503');

SELECT pg_temp.debe_funcionar('Si el usuario cambia de correo, la bitácora lo sigue',
    $$UPDATE usuarios.usuario SET correo = 'cliente.nuevo@prueba.test'
      WHERE correo = pg_temp.cliente_prueba()$$);

SELECT pg_temp.debe_cumplirse('Los registros quedan con el correo nuevo',
    (SELECT count(*) = 2 FROM admin.bitacora
     WHERE correo_usuario = 'cliente.nuevo@prueba.test'));
