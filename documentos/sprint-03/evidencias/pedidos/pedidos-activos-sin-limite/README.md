# Pedidos activos sin límite (PB-03, RF-29, RN-12)

Prueba del 02/12 en la base local, con la cuenta de cliente `cliente@correo.test`. Se confirmaron cinco compras seguidas, una tras otra, sin entregar ni cancelar ninguna. Ninguna se rechazó por tener pedidos activos. Cada compra es de un producto, con entrega personal y tarjeta (pago emulado).

| Paso | Captura | Qué muestra |
|---|---|---|
| 1 | `1-compra-1-confirmada.png` | Primera compra confirmada: pedido n.º 5, colocado y pagado. |
| 2 | `2-compra-2-confirmada.png` | Segunda compra confirmada con el n.º 5 todavía activo: pedido n.º 6. |
| 3 | `3-compra-3-confirmada.png` | Tercera compra confirmada: pedido n.º 7. |
| 4 | `4-compra-4-confirmada.png` | Cuarta compra confirmada: pedido n.º 8. |
| 5 | `5-compra-5-confirmada.png` | Quinta compra confirmada: pedido n.º 9. |
| 6 | `6-mis-pedidos.png` | «Mis pedidos» del cliente con los cinco pedidos colocados a la vez (más el n.º 4, que ya estaba activo). |
| 7 | `7-panel-pedidos-del-cliente.png` | El panel del administrador muestra los mismos pedidos del cliente, todos colocados. |

La prueba automática `RF-29, RN-12: el mismo cliente confirma cinco pedidos seguidos…` en `apps/server/modules/pedidos/confirmacion/confirmar-pedido.test.js` verifica lo mismo en el servicio.
