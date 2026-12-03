# Reportes seleccionados y propuestos

**Fecha:** 19 de noviembre de 2026

Estos son los reportes que vamos a hacer en el Sprint 3. Usamos la misma numeración del PDF del Sprint 3: los reportes 1 a 5 son obligatorios y de los electivos (6 a 10) elegimos el 7, el 8 y el 10, más el 6 si sobra tiempo. Cada reporte es una historia de usuario (HU-18 a HU-26) con sus criterios de aceptación en el Product Backlog.

## Reglas que aplican a todos

- **Acceso:** solo los ven las cuentas de administrador (incluidos los empleados), con el mismo inicio de sesión y manejo de sesiones del Sprint 2. Un cliente que entra a la ruta de un reporte recibe 403 y el intento queda en la bitácora; un visitante sin sesión recibe 401. Desde el requerimiento extra del 26/11, el **auditor** (HU-30) también los consulta y los exporta, sin poder cambiar nada ([`matriz-permisos.md`](../diseño/matriz-permisos.md) § 5; falta que el cliente lo confirme).
- **Filtros:** el rango de fechas es obligatorio en todos. Donde aplica se filtra también por familia, producto o cliente.
- **Presentación:** tabla con encabezados claros, montos en dólares con formato de moneda y totales generales cuando corresponde.
- **Gráficos:** 6 de los reportes llevan gráfico además de la tabla (el PDF pide al menos 3).
- **Exportación:** todos se exportan a CSV y a Excel con los mismos datos y el mismo orden de la pantalla.
- **Casos vacíos:** si no hay datos para los filtros elegidos, se muestra un mensaje claro en lugar de un error o una pantalla en blanco.
- **Desempeño:** las agrupaciones y los cruces se resuelven en la base de datos, con vistas y funciones del esquema `reportes`, nunca cargando las tablas en memoria. Meta: 5 segundos o menos sobre todo el histórico (RNF-03).
- **Qué cuenta como venta:** las líneas de los pedidos no cancelados, de todos los canales (tienda en línea, WhatsApp, Facebook, teléfono y presencial). Los montos van sin impuesto, que es lo que vende la tienda.
- **Integridad histórica:** todos leen el nombre, la familia, el precio, el costo y el margen guardados en la línea del pedido al momento de la venta (HU-27), no los datos actuales del producto. Por eso un reporte de un período pasado no cambia si después se modifica, desactiva o elimina un producto o una familia.

## Obligatorios

| # | Reporte | Historia | Contenido | Filtros | Gráfico | Entidades que cruza |
|---|---|---|---|---|---|---|
| 1 | Ventas por cliente | HU-18 | Por cliente: monto total comprado, cantidad de pedidos, ticket promedio y fecha de la última compra; de mayor a menor, con opción de Top N | Fechas, cliente, Top N | Barras horizontales del Top N | Cliente, Pedido, Línea del pedido |
| 2 | Ventas por familia | HU-19 | Por familia: monto vendido, unidades vendidas y porcentaje de participación sobre el total del período | Fechas, familia | Pastel de la participación | Familia, Producto, Línea del pedido |
| 3 | Margen por familia y por producto | HU-20 | Venta, costo, utilidad y margen (%) por familia y, al abrirla, por producto; margen obtenido frente al margen configurado en la familia y su diferencia | Fechas, familia, producto | Barras agrupadas: margen obtenido y configurado por familia | Familia, Producto, Línea del pedido |
| 4 | Ventas por período | HU-21 | Ventas agrupadas por día, semana o mes (a elección), con la variación porcentual respecto al período anterior | Fechas, agrupación, familia | Líneas de la evolución de las ventas | Pedido, Línea del pedido |
| 5 | Matriz cliente x familia | HU-22 | Tabla cruzada: clientes en las filas, familias en las columnas y el monto comprado en cada celda, con totales por fila y por columna | Fechas, cliente, familia | - (la tabla cruzada es la presentación) | Cliente, Pedido, Línea del pedido, Producto, Familia |

Cómo responden a las preguntas del PDF:

| Pregunta | Reporte |
|---|---|
| ¿Qué clientes generan más ventas y con qué frecuencia compran? | 1 (y 5 para ver en qué familias compra cada uno) |
| ¿Cómo se distribuyen las ventas entre las familias? | 2 y 5 |
| ¿Qué margen real deja cada familia y cada producto? | 3 |
| ¿Cómo evolucionan las ventas en el tiempo? | 4 |
| ¿Los reportes siguen siendo correctos aunque un producto o una familia cambie después de la venta? | Todos, por la integridad histórica (HU-27); se demuestra en la prueba SCRUM-208 |

## Electivos elegidos

| # | Reporte | Historia | Contenido | Gráfico | Qué necesita del modelo | Por qué lo elegimos |
|---|---|---|---|---|---|---|
| 7 | Inventario valorizado y alertas de reposición | HU-23 | Existencias x costo por producto y por familia; productos por debajo de su existencia mínima | Barras del valor por familia | Campo de existencia mínima por producto (migración 025) | Cubre RF-45 del SRS (reporte de inventario) y resuelve PB-29, que el cliente pidió: hoy el umbral de alerta es fijo en 2 unidades |
| 8 | Pedidos por estado | HU-24 | Cantidad y monto de pedidos por estado y tiempo promedio entre estados | Barras de pedidos por estado | Ninguno: el historial del pedido guarda la fecha de cada cambio de estado desde el Sprint 2 | Le sirve al negocio para ver cuánto tarda un pedido en despacharse y entregarse |
| 10 | Bitácora de modificaciones de pedidos | HU-25 | Pedidos modificados por un administrador: quién, cuándo y qué cambió (valor anterior y nuevo) | - | Ninguno: la tabla de auditoría existe desde el Sprint 2 (`admin.bitacora`) | El profe pidió este control ante empleados malintencionados (13/10, sección 3) y se apoya en los logs de auditoría (HU-28) |
| 6 | Productos más vendidos y sin movimiento (Could) | HU-26 | Top 10 por unidades y por monto; productos activos sin ventas en los últimos X días (X lo elige el usuario) | Barras del Top 10 | Ninguno | Si sobra tiempo; ayuda a decidir qué reponer y qué liquidar |

**Estados del reporte 8.** El PDF nombra los estados pendiente, pagado, enviado, entregado y cancelado. Usamos los del sistema, que son los del SRS más "en disputa", que el cliente pidió en la entrevista 2: colocado, procesado, en tránsito, entregado, cancelado y en disputa. "Pagado" no es un estado del pedido sino del pago, así que el reporte muestra aparte cuántos pedidos de cada estado están pagados.

## Considerados y no elegidos

| Reporte | Por qué no |
|---|---|
| 9 - Clientes nuevos vs. recurrentes | Buena parte de la pregunta ya la responde el reporte 1 (cantidad de pedidos y última compra por cliente). Preferimos asegurar la exactitud de los obligatorios, como pide el PDF |
| Ventas por canal (propuesto en la versión anterior de este documento) | Cruza solo pedido y línea del pedido, y el PDF pide que un reporte propio cruce al menos dos entidades y lo aprueben los profes. En su lugar, el reporte 4 se puede filtrar por canal |
| Movimientos de inventario (propuesto en la versión anterior) | Lo cubren el historial de movimientos de la pantalla "Mercancía" y el reporte 7 |
| Clientes frecuentes (propuesto en la versión anterior) | Es el reporte 1 obligatorio |

## Cambios al modelo para soportar los reportes

| Cambio | Para qué | Tarea |
|---|---|---|
| Migración 024: nombre del producto, familia, costo unitario y margen configurado en cada línea del pedido, guardados al vender | Integridad histórica y margen real (reportes 1 a 6) | SCRUM-178, SCRUM-179 |
| Migración 025: existencia mínima por producto | Reporte 7 | SCRUM-188 |
| Migración 026: bitácora con identificador propio, correo opcional y categoría del evento | Logs de auditoría y reporte 10 | SCRUM-193 |
| Vista base de las líneas de venta e índices por fecha del pedido | Una sola fuente para todos los reportes y desempeño | SCRUM-174 |

El precio unitario y la tasa de impuesto ya se guardan en la línea desde el Sprint 2. Además, desde el Sprint 2 un producto con historial no se borra físicamente (queda "eliminado" y conserva sus ventas) y una familia con productos no se puede eliminar. La estrategia de integridad combina las dos opciones del PDF: guardar los datos en la línea del pedido e impedir el borrado físico de lo que tiene ventas.

## Responsables

| Parte | Responsable | Tarea |
|---|---|---|
| Vista base, índices y datos de prueba | Joaquín Rodríguez | SCRUM-173, SCRUM-174 |
| Módulo de reportes en el servidor (rutas, filtros, casos vacíos) | Jeferson Marín | SCRUM-175 |
| Pantalla, filtros y gráficos | Agustín Soto | SCRUM-176 |
| Exportación a CSV y Excel | Agustín Soto | SCRUM-177 |
| Reportes 1 a 4 (servidor) | Jeferson Marín | SCRUM-181 a SCRUM-184 |
| Reporte 5 (servidor) | Joaquín Rodríguez | SCRUM-185 |
| Reportes 1 a 3 (pantallas) | Agustín Soto | SCRUM-186 |
| Reportes 4 y 5 (pantallas) | Juan Loaiza | SCRUM-187 |
| Reporte 7 | Joaquín Rodríguez | SCRUM-189 |
| Reporte 8 | Juan Loaiza | SCRUM-190 |
| Reporte 10 | Agustín Soto | SCRUM-191 |
| Reporte 6 | Jeferson Marín | SCRUM-192 |
| Manual de usuario del módulo de reportes | Agustín Soto | SCRUM-210 |

## Cómo se verifica cada uno

| # | Verificación |
|---|---|
| 1 | La suma de los montos de todos los clientes es igual al total de ventas del reporte 4 en el mismo período |
| 2 | **Contra SQL directo (SCRUM-208):** monto y unidades por familia comparados con una consulta sobre las líneas de los pedidos del período |
| 3 | **Contra SQL directo (SCRUM-208):** venta, costo y utilidad por familia comparados con una consulta sobre las líneas; el margen configurado coincide con el que tenía la familia al vender |
| 4 | La variación de cada período coincide con el cálculo a mano a partir de los dos totales |
| 5 | Los totales por fila coinciden con el reporte 1 y los totales por columna con el reporte 2 |
| 7 | Las existencias de diez productos coinciden con `catalogo.producto.stock` (verificación de RF-45) |
| 8 | El tiempo entre estados de un pedido coincide con las fechas de su historial |
| 10 | Cada edición hecha a un pedido de prueba aparece con su usuario, fecha y valores |
| Todos | **Integridad histórica (SCRUM-208):** el reporte de un mes pasado da lo mismo antes y después de cambiar el costo o el margen de una familia y de eliminar o desactivar un producto |
| Todos | **Seguridad (SCRUM-209):** un cliente con sesión recibe 403 en la ruta de cada reporte |
