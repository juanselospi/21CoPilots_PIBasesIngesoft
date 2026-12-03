# Confirmar los pagos con SINPE Móvil, efectivo y contra entrega (HU-32, SCRUM-225)

Prueba del 02/12 en el navegador, contra la base local, con la rama `feature/confirmacion-de-pagos`. La tienda se usó con `cliente@correo.test` y el panel con la cuenta del propietario (`admin@dchobbies.test`). Se hicieron dos compras con SINPE Móvil de un LEGO Creator Space Shuttle ($153,33): el pedido n.º 12, con el comprobante `20261202001`, se confirmó, y el n.º 13, con el comprobante `20261202002`, se rechazó. Capturas a 1366x800.

| Paso | Captura | Qué muestra |
|---|---|---|
| 1 | `01-checkout-sinpe.png` | En el paso de pago, al elegir SINPE Móvil se pide el número de comprobante y se explica que el pago queda por confirmar hasta que la tienda lo revise. |
| 2 | `02-checkout-comprobante-obligatorio.png` | Sin comprobante no se avanza. Acepta de 4 a 50 letras, números o guiones, la misma regla del servidor. |
| 3 | `03-checkout-revision.png` | El resumen muestra «SINPE Móvil, comprobante 20261202001» y avisa que el pago queda por confirmar. |
| 4 | `04-confirmacion-pago-por-confirmar.png` | Después de comprar, el pago dice «Pago por confirmar» y la nota dice que la factura se emite cuando la tienda confirme el SINPE. |
| 5 | `05-mis-pedidos-pago-por-confirmar.png` | «Mis pedidos» muestra el estado del pago al lado del estado del pedido. |
| 6 | `06-mi-pedido-pago-por-confirmar.png` | En el detalle, el pago SINPE con su comprobante, «Pago por confirmar» y el aviso de la factura. |
| 7 | `07-panel-filtro-pago-por-confirmar.png` | En el panel, el filtro «Pago por confirmar» del listado deja solo los pedidos con un pago pendiente: el n.º 12 (SINPE) y el n.º 4 (contra entrega, de los datos de prueba). |
| 8 | `08-panel-detalle-pago-sinpe.png` | El detalle del pedido tiene una sección «Pagos» con el comprobante y los botones «Confirmar pago» y «Rechazar pago». |
| 9 | `09-panel-dialogo-confirmar-pago.png` | «Confirmar pago» pide confirmación y recuerda revisar que el comprobante esté en la cuenta del negocio. |
| 10 | `10-panel-pago-confirmado-con-factura.png` | El pago queda «Pagado», con quién lo confirmó y cuándo. El aviso dice el número de la factura emitida y el detalle pasa a «Pagado $153,33» y «Por cobrar $0,00». |
| 11 | `11-mi-pedido-pagado.png` | El cliente ve el pago confirmado, con la fecha, y el botón «Ver la factura». |
| 12 | `12-factura.png` | La factura del pedido n.º 12, «Pagado con SINPE Móvil». |
| 13 | `13-panel-rechazar-sin-motivo.png` | «Rechazar pago» pide el motivo, que el cliente va a ver. Sin motivo, el botón está deshabilitado. |
| 14 | `14-panel-rechazar-con-motivo.png` | Con el motivo escrito; el contador marca el límite de 300 caracteres del servidor. |
| 15 | `15-panel-pago-rechazado.png` | El pago queda «Pago rechazado», con quién lo rechazó, cuándo y el motivo. El pedido sigue «Colocado» y «Por cobrar» sigue en $153,33. |
| 16 | `16-mi-pedido-pago-rechazado.png` | El cliente ve el rechazo con el motivo, en rojo, y que debe escribirle a la tienda. |
| 17 | `17-panel-dialogo-pago-recibido.png` | En un pedido contra entrega (n.º 4), el chip dice «Pago contra entrega» y el botón es «Pago recibido». Se abrió el diálogo y se dio «Volver», para no cambiar los datos de prueba. |
| 18 | `18-panel-listado-estados-de-pago.png` | El listado del panel con los pagos de `cliente@correo.test`: pagados y rechazados. |
| 19 | `19-mis-pedidos-estados-de-pago.png` | La lista del cliente con los mismos estados. |
| 20 | `20-venta-manual-sinpe-comprobante.png` | En «Ventas» del panel, al elegir SINPE Móvil también se pide el comprobante, porque el servidor ya lo exige en las ventas manuales. |

Lo que no se ve en las capturas:

- El efectivo de una venta manual también queda «Pago por confirmar» y lleva el botón «Pago recibido». Al registrar la venta, el aviso dice que el pago queda por confirmar en el detalle del pedido. El datáfono se aprueba al registrarse.
- Un pedido cancelado ya no muestra «Confirmar pago», porque el servidor no lo permite; sí se puede rechazar.
- Si otra persona ya revisó el pago, el diálogo muestra el mensaje del servidor y el detalle se vuelve a leer.
- «Pago recibido» confirma el monto del pago. El servidor no recibe un monto distinto, así que el diálogo no lo pide.
