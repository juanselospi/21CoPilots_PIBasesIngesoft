# Prueba de regresión del Sprint 3

Prueba del 29/11 contra `develop` (hasta el PR #166), con la base reconstruida con `npm run db:reset`. Revisa que lo de los sprints anteriores siga funcionando después de lo nuevo del Sprint 3 (reportes, auditor, confirmación de pagos y Mis pedidos).

## Pruebas automáticas

| Suite | Comando | Resultado |
|---|---|---|
| Base de datos | `npm run db:test` en `database` | 292 de 292 |
| Servidor | `npm test` en `apps/server` | 536 de 536 |
| Cliente | `node --test 'src/utils/*.test.js'` en `apps/client` | 136 de 136 |
| Cliente | `npm run lint` y `npm run build` | Sin errores |

## Recorrido completo en el navegador

Con el servidor y el cliente levantados, siguiendo el flujo del guion de la demo. Capturas a 1366x800.

| # | Área | Qué se hizo | Qué se vio | Captura |
|---|---|---|---|---|
| 1 | Importar | Productos, "Cargar Excel" con la plantilla oficial y una fila nueva (`VDJ-900`) | 1 nuevo, 0 actualizados, 0 rechazados | `01-importar-excel.png` |
| 2 | Familias | "Agregar familia": `Figuras Anime`, importación 10 %, margen 25 % | La familia queda activa en la lista | `02-familia-creada.png` |
| 3 | Productos | "Agregar producto": `ANI-900 Figura Demo`, costo 100, 3 unidades, sin margen propio | Precio final $155,38 con la importación y el margen de la familia | `03-producto-formulario.png`, `03-producto-creado.png` |
| 4 | Inventario | Mercancía, ingreso de 5 unidades de `FUN-001` a $9 | Pasa de 2 a 7 unidades y sale de las alertas (7 a 6) | `04-ingreso-de-mercancia.png` |
| 5 | Registro | "Crear cuenta" vacío y después completo | Marca todos los campos a la vez; con los datos queda con sesión iniciada | `05-registro-campos-obligatorios.png`, `05-registro-listo.png` |
| 6 | Carrito | Pedir 9 del vinilo `VIN-003`, que tiene 2 | El carrito no cambia y avisa el máximo disponible | `06-maximo-disponible.png` |
| 7 | Carrito | Agregar `VDJ-001` y `FUN-002` | Subtotal $87,01, impuesto $11,31, total $98,32 | `07-carrito.png` |
| 8 | Compra | Mensajero y tarjeta que termina en 0000 | Pago rechazado y el carrito sigue igual | `08-pago-rechazado.png` |
| 9 | Compra | "Reintentar" con otra tarjeta | Pedido n.º 1, colocado y pagado, total $101,82 | `09-pedido-confirmado.png` |
| 10 | Compra | "Ver la factura" | Factura con emisor, cédula del cliente, líneas y totales | `10-factura.png` |
| 11 | Pedidos | Admin: "Marcar procesado" y quitar la línea de `FUN-002` | El diálogo avisa que lo cobrado queda como crédito | `11-quitar-linea-pagada.png` |
| 12 | Créditos | Confirmar | Crédito a favor de $16,96, la unidad vuelve al inventario y queda en el historial | `12-credito-a-favor.png` |
| 13 | Pedidos | "Marcar en tránsito" | La edición queda bloqueada con el motivo | `13-pedido-en-transito.png` |
| 14 | Mis pedidos | Cliente: "Recibí mi pedido" | Queda entregado y la línea de tiempo suma "Entregado" | `14-recibi-mi-pedido.png` |
| 15 | Créditos | Cliente: Mi cuenta, "Movimientos" | Saldo a favor de $16,96 con el pedido de donde sale | `15-saldo-a-favor.png` |
| 16 | Reportes | Admin: "Ventas por cliente" de hoy | El cliente nuevo con $72,00 (sin impuesto y sin la línea que se quitó) | `16-venta-en-reportes.png` |

No salió ningún fallo en el flujo de los sprints anteriores.

## Lo que encontró

| Hallazgo | Qué se hizo |
|---|---|
| La contraseña incorrecta de un usuario que existe no queda en la bitácora | Se corrigió con SCRUM-194 (PR #179) y la prueba de seguridad del 2/12 lo confirma (ver `../seguridad/README.md`) |
| El servidor guarda en la bitácora `pago_confirmado`, `pago_rechazado`, `auditor_creado` y `estado_auditor_cambiado` (PR #160 y #165), pero `apps/client/src/utils/bitacora.js` no los tiene en `EVENTOS` ni en `ENTIDADES`. No se pueden filtrar en Configuración, Bitácora, y en la tabla salen con el nombre crudo | Se corrigió con SCRUM-196 (PR #186): la pantalla ya conoce todos los eventos del servidor (ver `../bitacora/`) |
