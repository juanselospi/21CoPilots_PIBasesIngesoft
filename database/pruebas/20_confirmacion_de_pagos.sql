-- Confirmar o rechazar pagos (028, C-29)

SELECT pg_temp.pedido_prueba();

SELECT pg_temp.debe_funcionar('Un pago con SINPE queda pendiente con su comprobante',
    $$INSERT INTO pagos.pago (num_referencia, monto, metodo_pago, estado_pago, num_comprobante, correo_cliente, num_carrito)
      SELECT 'PRB-SINPE-1', 50, 'sinpe_movil', 'pendiente', '123456789', correo_cliente, num_carrito
      FROM   pedidos.pedido WHERE correo_cliente = pg_temp.cliente_prueba() LIMIT 1$$);

SELECT pg_temp.debe_fallar('Un comprobante en blanco se rechaza',
    $$UPDATE pagos.pago SET num_comprobante = '  ' WHERE num_referencia = 'PRB-SINPE-1'$$, '23514');

SELECT pg_temp.debe_fallar('Un pago no se marca revisado sin decir cuándo',
    $$UPDATE pagos.pago SET estado_pago = 'aprobado', confirmado_por = pg_temp.admin_prueba()
      WHERE num_referencia = 'PRB-SINPE-1'$$, '23514');

SELECT pg_temp.debe_fallar('Un administrador no rechaza un pago sin motivo',
    $$UPDATE pagos.pago SET estado_pago = 'rechazado', confirmado_por = pg_temp.admin_prueba(), fecha_confirmacion = now()
      WHERE num_referencia = 'PRB-SINPE-1'$$, '23514');

SELECT pg_temp.debe_fallar('Un pago aprobado no lleva motivo de rechazo',
    $$UPDATE pagos.pago SET estado_pago = 'aprobado', confirmado_por = pg_temp.admin_prueba(), fecha_confirmacion = now(),
             motivo_rechazo = 'No llegó'
      WHERE num_referencia = 'PRB-SINPE-1'$$, '23514');

SELECT pg_temp.debe_fallar('Solo un administrador confirma un pago',
    $$UPDATE pagos.pago SET estado_pago = 'aprobado', confirmado_por = 'nadie@prueba.test', fecha_confirmacion = now()
      WHERE num_referencia = 'PRB-SINPE-1'$$, '23503');

SELECT pg_temp.debe_funcionar('Un administrador confirma el pago con quién y cuándo',
    $$UPDATE pagos.pago SET estado_pago = 'aprobado', confirmado_por = pg_temp.admin_prueba(), fecha_confirmacion = now()
      WHERE num_referencia = 'PRB-SINPE-1'$$);

SELECT pg_temp.debe_fallar('Un pago aprobado no vuelve a pendiente',
    $$UPDATE pagos.pago SET estado_pago = 'pendiente', confirmado_por = NULL, fecha_confirmacion = NULL
      WHERE num_referencia = 'PRB-SINPE-1'$$, '23514');

SELECT pg_temp.debe_funcionar('Un administrador rechaza otro pago con su motivo',
    $$INSERT INTO pagos.pago (num_referencia, monto, metodo_pago, estado_pago, num_comprobante, confirmado_por,
                              fecha_confirmacion, motivo_rechazo, correo_cliente, num_carrito)
      SELECT 'PRB-SINPE-2', 50, 'sinpe_movil', 'rechazado', '987654321', pg_temp.admin_prueba(), now(),
             'El comprobante no aparece en la cuenta', correo_cliente, num_carrito
      FROM   pedidos.pedido WHERE correo_cliente = pg_temp.cliente_prueba() LIMIT 1$$);

SELECT pg_temp.debe_fallar('Un pago rechazado tampoco cambia de estado',
    $$UPDATE pagos.pago SET estado_pago = 'aprobado', motivo_rechazo = NULL WHERE num_referencia = 'PRB-SINPE-2'$$, '23514');

SELECT pg_temp.debe_funcionar('Un rechazo de la pasarela sigue sin administrador ni motivo',
    $$INSERT INTO pagos.pago (num_referencia, monto, metodo_pago, estado_pago, correo_cliente, num_carrito)
      SELECT 'PRB-TARJETA-1', 50, 'tarjeta', 'rechazado', correo_cliente, num_carrito
      FROM   pedidos.pedido WHERE correo_cliente = pg_temp.cliente_prueba() LIMIT 1$$);
