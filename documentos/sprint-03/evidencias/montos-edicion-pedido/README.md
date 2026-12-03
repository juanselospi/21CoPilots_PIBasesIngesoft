# Montos al editar un pedido pagado (HU-31, SCRUM-222)

Prueba del 02/12 en la base local con la cuenta del propietario (`admin@dchobbies.test`), sobre el pedido n.º 7 de `cliente22@correo.test`: está procesado y pagado ($394,74). Cada diálogo pide al servidor la vista previa del cambio (`?vistaPrevia=true`, SCRUM-221), que hace el cambio y lo deshace, así los montos son los mismos que quedan al confirmar. «Confirmar» se habilita cuando los montos ya llegaron.

| Paso | Captura | Qué muestra |
|---|---|---|
| 1 | `1-detalle-pagado-credito-por-cobrar.png` | Debajo del total, el detalle muestra siempre «Pagado», «Crédito otorgado» y «Por cobrar», también en cero. |
| 2 | `2-agregar-montos.png` | Agregar un producto: antes de confirmar, pagado, total actual, total nuevo, crédito ($0,00) y lo que falta cobrar ($79,99). |
| 3 | `3-agregar-aviso.png` | El aviso de éxito repite esos números con lo que quedó guardado. |
| 4 | `4-quitar-linea-no-cobrada-credito-cero.png` | **Criterio de aceptación:** quitar la línea que se agregó después y no se cobró muestra crédito **$0,00** antes de confirmar. |
| 5 | `5-quitar-aviso.png` | El aviso del cambio guardado, también con crédito $0,00, y el detalle de vuelta a «Por cobrar» $0,00. |
| 6 | `6-quitar-linea-pagada-credito.png` | Quitar una línea pagada: el crédito exacto que quedaría a favor del cliente ($314,64), en vez del texto anterior «lo cobrado queda como crédito», que no decía el monto. No se confirmó. |
| 7 | `7-cambiar-cantidad-montos.png` | Cambiar la cantidad ahora pasa por un diálogo: de 3 a 2 unidades deja un crédito de $104,88. No se confirmó. |
| 8 | `8-reemplazar-montos.png` | Reemplazar por un producto de menor precio: el total no cambia y no hay crédito ni nada por cobrar. No se confirmó. |
| 9 | `9-pedido-sin-pagar-solo-totales.png` | En un pedido sin pagar (n.º 4 de `cliente@correo.test`, pago pendiente), el diálogo solo muestra el total actual y el nuevo, sin hablar de crédito. No se confirmó. |
| 10 | `10-avanzar-con-saldo-por-cobrar.png` | Con algo ya pagado y una diferencia sin cobrar (se agregó un producto), al marcar el pedido «Procesado», «En tránsito» o «Entregado» sale un aviso con el monto. Solo avisa y no bloquea, porque el sistema todavía no registra el cobro de una diferencia. No sale en pedidos sin ningún pago aprobado (contra entrega, SINPE por confirmar), donde que todo esté por cobrar es lo normal. Se dio «Volver» y después se quitó el producto para dejar el pedido como estaba. |
| 11 | `11-chip-falta-cobrar.png` | En el detalle, un pedido pagado con una diferencia sin cobrar ya no dice «Pagado» sino «Falta cobrar $79,99», en amarillo y con otro ícono. Si el último pago está pendiente, por ejemplo un SINPE por confirmar, sigue diciendo «Pago pendiente», porque confirmarlo cubre la diferencia. El listado lo muestra igual desde la captura 12. |
| 12 | `12-listado-falta-cobrar.png` | El listado de pedidos también dice «Falta cobrar $79,99». El servidor manda en cada fila la diferencia con la misma cuenta que el detalle; en los 211 pedidos de la base local, el listado y el detalle dan el mismo monto. |

«Por cobrar» usa la misma cuenta que el servidor para los créditos: el precio con impuesto de cada unidad por la cantidad, más el envío. Por eso puede diferir por un centavo del «Total» del pedido, que calcula el impuesto sobre el subtotal. Por ejemplo, este pedido muestra un total de $394,73 y se cobraron $394,74.
