# Guion de la demostración del Sprint 3

Equipo Twenty One CoPilots. Demo interna: martes 1 de diciembre de 2026. Presentación en vivo: jueves 3 de diciembre de 2026.

Este guion recorre el flujo que pide el PDF del Sprint 3: el administrador gestiona productos y familias, un cliente compra y el administrador ve esa venta en los reportes. Además muestra lo nuevo del sprint: integridad histórica de las ventas, montos al editar un pedido pagado, seguimiento del pedido por el cliente, pedidos por estado, exportación, bitácora, perfil de auditor y seguridad. La columna "Quién" sigue lo que implementó cada integrante; se puede ajustar en la demo interna.

Duración objetivo: 20 minutos, más 5 de preguntas.

## Antes de empezar

1. Estar en la última versión de `develop`.
2. En `apps/client` y `apps/server`, correr `npm ci`.
3. En `database`, correr `npm run db:up` y después `npm run db:reset`. Esto borra la base local y la deja con todas las migraciones y los datos de prueba (30 clientes y unos 200 pedidos de septiembre a noviembre). Después, `npm run db:test` tiene que pasar completo.
4. Levantar el servidor con `npm run start` en `apps/server` y el cliente con `npm run dev` en `apps/client`.
5. Abrir dos ventanas del navegador: una normal para el panel y una de incógnito para la tienda, así cada una tiene su propia sesión.
6. Tener abierta una tercera pestaña de incógnito para la parte del auditor, que necesita otra sesión.

| Cuenta | Correo | Contraseña |
|---|---|---|
| Propietario (administrador) | `admin@dchobbies.test` | `Admin123!` |
| Auditor | `auditor@dchobbies.test` | `Auditor123!` |
| Cliente de prueba | `cliente@correo.test` | `Cliente123!` |
| Cliente de la demo | La que se crea en el paso 7 | `Clave123!` |

## Recorrido

### 1. El administrador gestiona familias y productos (4 min)

| # | Quién | Qué hacer | Qué se tiene que ver |
|---|---|---|---|
| 1 | Jeferson | Panel, Familias, "Agregar familia": `Figuras Anime`, importación 10 %, margen 25 %. | La familia aparece en la lista. |
| 2 | Jeferson | Panel, Productos, "Agregar producto": `Figura Demo`, familia `Figuras Anime`, costo 100, sin margen propio, 3 unidades. | El producto hereda el margen de la familia. Precio final cerca de $155,38. En su historial de inventario sale el ingreso «Existencias iniciales» de 3 unidades. |
| 3 | Jeferson | Editar la familia y cambiar el margen a 30 %. Volver a ver el producto. | El precio final sube a cerca de $161,59 sin tocar el producto. |
| 4 | Agustín | Abrir "Alertas" en el menú: `Funko Pop! Goku` tiene 2 unidades, igual a su existencia mínima. En Mercancía, registrar un ingreso de 5 unidades a costo 9. | El ingreso queda en el historial con su costo y el producto sale de las alertas. |

### 2. Un cliente compra en la tienda (6 min)

| # | Quién | Qué hacer | Qué se tiene que ver |
|---|---|---|---|
| 5 | Juan | En la ventana de incógnito: Inicio y "Ver todo". | "Recién llegados" muestra `Funko Pop! Goku`, que acaba de entrar en el paso 4. |
| 6 | Juan | En el buscador del encabezado escribir `vdj-002`. | Sale primero `Control DualSense` aunque su nombre no tenga el código. |
| 7 | Juan | "Crear cuenta": enviar el formulario vacío. Después llenarlo y aceptar los términos. | Todos los campos obligatorios se marcan en rojo a la vez. Con los datos completos, queda con sesión iniciada. |
| 8 | Juan | Ficha del vinilo de Cowboy Bebop (`VIN-003`): pedir 9 unidades. | Mensaje "El máximo disponible es 2." y el contador no cambia. |
| 9 | Juan | Agregar 1 de `The Legend of Zelda: Tears of the Kingdom` y 1 de `Funko Pop! Pikachu`. Ir al carrito. | Líneas, subtotal, impuesto y total. |
| 10 | Juan | "Finalizar compra", Mensajero, tarjeta `4111 1111 1111 0000`, vencimiento `08/29`, CVV `123`. | La tarjeta se reconoce como Visa. Pantalla de pago rechazado y el carrito sigue igual. |
| 11 | Juan | "Reintentar" con la tarjeta `4242 4242 4242 4242`. | Confirmación con número de pedido y estado "Colocado". |
| 12 | Juan | "Ver la factura". | Factura con el emisor, la cédula del cliente y los totales. |

### 3. El administrador atiende el pedido y el cliente lo sigue (4 min)

| # | Quién | Qué hacer | Qué se tiene que ver |
|---|---|---|---|
| 13 | Agustín | Panel, Pedidos: abrir el pedido nuevo y darle "Marcar procesado". | El estado cambia y queda en el historial. |
| 14 | Agustín | Antes de guardar, bajar a 0 la línea de Pikachu (quitarla). | Antes de confirmar, el diálogo muestra lo pagado, el total actual y el nuevo, y el crédito exacto que va a quedar. Al confirmar, el aviso repite el crédito, el inventario se repone y el detalle muestra «Pagado», «Crédito otorgado» y «Por cobrar». |
| 15 | Agustín | "Marcar en tránsito". | La edición del pedido queda bloqueada con el motivo. |
| 16 | Juan | En la tienda, "Mis pedidos": filtrar por "En tránsito" y abrir el pedido. | Sale solo ese pedido. El detalle tiene la línea de tiempo: colocado, procesado y en tránsito, con sus fechas. |
| 17 | Juan | "Recibí mi pedido" y confirmar. | El pedido queda "Entregado", el botón desaparece y la línea de tiempo suma "Entregado". En el filtro "Entregados" ya aparece. |

### 4. El administrador ve la venta en los reportes (4 min)

El período por defecto es el mes en curso, así que la venta de la demo es la única de diciembre y se reconoce fácil.

| # | Quién | Qué hacer | Qué se tiene que ver |
|---|---|---|---|
| 18 | Agustín | Panel, Reportes, "Ventas por cliente". | El cliente de la demo aparece con el monto de su compra, 1 pedido y la fecha de hoy. Gráfico de barras del Top. |
| 19 | Joaquín | La matriz de cliente por familia con el período del 1 de septiembre a hoy. Deslizar la tabla de lado. | Una fila por cliente y una columna por familia; el nombre del cliente se queda fijo al deslizar. Los totales del pie coinciden con los de "Ventas por cliente". |
| 20 | Juan | "Pedidos por estado" con el mismo período. | Los seis estados, cuántos están pagados, el monto y las horas promedio para llegar a cada estado. El pedido de la demo cuenta en "Entregado". |
| 21 | Agustín | Exportar el reporte del paso 19 a Excel y abrirlo. | El archivo trae las mismas filas, columnas y totales de la pantalla. |

### 5. Integridad histórica, bitácora y seguridad (2 min)

| # | Quién | Qué hacer | Qué se tiene que ver |
|---|---|---|---|
| 22 | Joaquín | Anotar el total de "Ventas por cliente" de septiembre a noviembre. Cambiar el margen de la familia `Videojuegos` y desactivar `Funko Pop! Pikachu`. Volver a generar el reporte. | El total es exactamente el mismo: cada venta guarda el precio, el costo y el margen de ese momento. |
| 23 | Jeferson | Panel, «Cuentas y bitácora», pestaña Bitácora: filtrar por la categoría «Pedidos». | Cada cambio con quién lo hizo, cuándo y el valor anterior y nuevo, incluido "Recibí mi pedido" con el correo del cliente. |
| 24 | Jeferson | En la pestaña del auditor, iniciar sesión como auditor. | Entra a su panel (`/auditoria`) y solo ve la bitácora y los reportes, sin botones para cambiar nada. |
| 25 | Jeferson | En la tienda, cerrar sesión e intentar entrar 5 veces con `cliente@correo.test` y una contraseña mala. | Al quinto intento sale "Demasiados intentos fallidos" con los minutos de espera. En la bitácora, cada intento queda con el motivo «Contraseña incorrecta» y el bloqueo aparte. |

## Si preguntan

- **El pago es emulado.** Una tarjeta que termina en `0000` siempre se rechaza. SINPE Móvil queda «por confirmar» con su comprobante hasta que el administrador lo confirma o lo rechaza en el detalle del pedido; contra entrega y efectivo se confirman con «Pago recibido». La factura sale al confirmar.
- **Los reportes leen lo que se guardó al vender**, no los datos de hoy del producto. Por eso cambiar un margen o eliminar un producto no cambia las ventas pasadas (paso 22).
- **El tiempo entre estados** se calcula con la primera vez que el pedido llegó a cada estado, así una disputa no lo cuenta dos veces.
- **El auditor no puede cambiar nada**: el servidor le responde 403 en todo lo que modifica datos, aunque escriba la ruta a mano, y queda en la bitácora.
- **La factura dice "POR DEFINIR"** en la cédula jurídica y la dirección del emisor porque DC Hobbies todavía no nos pasa esos datos (SCRUM-200).

## Si sobra tiempo

| Qué hacer | Qué se tiene que ver |
|---|---|
| Panel, Reportes, «Inventario valorizado» y después «Productos bajo su existencia mínima». | El valor del inventario por familia con su gráfico, y los productos que llegaron a su mínimo, los que más faltan primero. |
| En la tienda, comprar con SINPE Móvil y escribir un número de comprobante. En el panel, abrir el pedido y darle «Confirmar pago». | En «Mis pedidos» el pago sale «por confirmar». Al confirmarlo, el pago queda aprobado y se emite la factura. |

## Plan B

| Si pasa esto | Hacemos esto |
|---|---|
| La base queda en un estado raro | `npm run db:reset` en `database` tarda menos de un minuto; se repite desde la parte donde se cayó |
| El pago con tarjeta falla por otra razón | Seguir con "Contra entrega" y explicar el rechazo con la captura del paso 10 |
| El servidor o el cliente no levantan en la laptop de la presentación | Usar la segunda laptop, que tiene que quedar lista con los pasos de "Antes de empezar" el mismo día |
| Un reporte tarda o no responde | Mostrar la captura de ese reporte de `evidencias/reportes/` y seguir con el siguiente |
| Algo no se ve como dice el guion | Decirlo, mostrar la captura de la demo interna y seguir: no improvisar arreglos en vivo |

## Demo interna del 1 de diciembre

Lo que se tiene que hacer ese día, con todo el equipo:

1. Correr el guion completo desde "Antes de empezar" en la laptop de la presentación y medir el tiempo de cada parte.
2. Anotar cada paso que falle o que no se vea como dice "Qué se tiene que ver" y crear la tarea en Jira con el número del paso.
3. Sacar las capturas del plan B de cada parte.
4. Confirmar quién presenta cada parte y quién maneja la laptop.
