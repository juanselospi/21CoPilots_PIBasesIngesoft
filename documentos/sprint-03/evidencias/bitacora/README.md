# Logs de auditoría en la bitácora (HU-28)

Prueba del 2/12 en Chrome, a 1366 px, contra `develop` hasta el PR #196 con `npm run db:reset`. La bitácora se consulta en **Configuración → Bitácora** con la cuenta del propietario.

Antes de las capturas se generó esta actividad:

- **Sesiones:**
  - seis intentos con `cliente01@correo.test` y una contraseña mala: el quinto lo bloquea y el sexto llega durante el bloqueo;
  - un intento con un correo que no tiene cuenta;
  - `cliente02@correo.test` entra y sale.
- **Cobros:**
  - una compra con tarjeta aprobada;
  - una con la tarjeta que la pasarela simulada rechaza (termina en `0000`);
  - una contra entrega;
  - una venta manual en efectivo marcada después como «Pago recibido».
- **Catálogo:** una familia y un producto nuevos, y un cambio de nombre del producto.

| Captura | Qué muestra |
|---|---|
| `1-contrasena-incorrecta-mismo-mensaje.jpg` | `cliente06@correo.test` con una contraseña mala: el mensaje de siempre, «Correo o contraseña incorrectos.» |
| `2-sesiones.jpg` | Filtro «Sesiones»: inicios y cierres con el rol, y el intento fallido de `cliente06` con el motivo «Contraseña incorrecta» |
| `3-intentos-bloqueo-y-durante-el-bloqueo.jpg` | Filtro por `cliente01@correo.test`. Muestra los cinco intentos con «Contraseña incorrecta», el bloqueo de 10 minutos y el intento que llegó durante el bloqueo |
| `4-correo-sin-cuenta.jpg` | El intento con `nadie.existe@dchobbies.test`: guarda el correo que se escribió, marcado «Sin cuenta», con el motivo «El correo no tiene cuenta» |
| `5-pagos-y-factura.jpg` | Filtro «Pagos y facturas»: el cobro en efectivo pendiente, su confirmación con el valor anterior y el nuevo, y la factura que se emitió al confirmarlo |
| `6-cobros-aprobado-rechazado-y-pendientes.jpg` | Solo «Cobro registrado»: tarjeta aprobada, tarjeta rechazada con su motivo, contra entrega y efectivo pendientes, cada uno con su pedido, monto y medio de pago |
| `7-catalogo-por-usuario.jpg` | Filtro «Catálogo» y usuario `admin@dchobbies.test`: la familia y el producto nuevos con sus valores, y el cambio de nombre con el valor anterior y el nuevo |

## Notas

- **Cobro rechazado:** cuando la pasarela rechaza la tarjeta, la compra se revierte y no queda pedido. El registro igual guarda el número de carrito que se intentó pagar.
- **Pago con crédito:** no tiene captura. Lo cubre la prueba «HU-28: con crédito parcial quedan en la bitácora los dos cobros, el del crédito y el de la tarjeta».
- **Contraseña:** ni la contraseña escrita ni su hash se guardan en la bitácora. Lo revisan la parte 3 de la prueba de seguridad (`../seguridad/`) y la prueba «HU-28: la contraseña incorrecta de un usuario válido queda en la bitácora con su correo, la IP y el motivo».
