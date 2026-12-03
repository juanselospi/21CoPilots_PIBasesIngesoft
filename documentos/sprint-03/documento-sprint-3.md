# Documento del Sprint 3

Reportes de negocio y cierre del sistema · Equipo Twenty One CoPilots · Cliente: Daniel Cabezas

Sprint: 11 de noviembre - 4 de diciembre de 2026 · Estado al 29 de noviembre de 2026 (congelamiento) · Documento base: Documento del Sprint 2 v1.0

| Integrante | Carné | Rol Scrum |
|---|---|---|
| Joaquín Rodríguez Contreras | C4J075 | Product Owner |
| Juan Loaiza | B74200 | Scrum Master |
| Agustín Soto | C4K199 | Developer |
| Jeferson Marín | C24549 | Developer |

Este es el texto del documento. El PDF (`sprint-3.pdf`) se arma con este archivo y con los de cada sección: `sprint-backlog-sprint-3.md` (sección 5), `product-backlog-sprint-3.md` (sección 6), `historias-de-usuario.md` (sección 7) y `retrospectiva.md` (sección 8). Si cambia alguno, hay que volver a generar el PDF.

## 1. Introducción

Este documento resume lo que hicimos en el Sprint 3 de **DC Hobbies Cultura Geek Online**, el último del proyecto. En el Sprint 2 la tienda ya vendía de punta a punta; en este sprint el objetivo fue que el administrador pueda analizar el negocio con reportes, que las ventas pasadas no cambien aunque después se modifique el catálogo, que lo importante quede en la bitácora y cerrar lo que quedaba pendiente.

La meta que pusimos en el Sprint Backlog fue: *«Cerrar el proyecto. Que el administrador pueda analizar el negocio con los 5 reportes obligatorios y 4 electivos (con filtros, gráficos y exportación), que las ventas viejas no cambien aunque después se modifique o se borre un producto o una familia, que lo importante quede en la bitácora y que todo el ciclo funcione junto sin romper nada de los sprints anteriores».*

**Resultado del sprint al 29/11, en pocas palabras:**

- **Reportes:** el módulo de reportes del servidor y la pantalla con filtros, tabla, totales y gráficos están listos. Están el reporte 1 (ventas por cliente) y el 5 (matriz cliente x familia), y el 8 (pedidos por estado) espera su revisión. Los reportes 2, 3, 4, 6, 7 y 10 y la exportación no están en `develop`.
- **Integridad histórica:** terminada. Cada línea de un pedido guarda el nombre, la familia, el costo y los márgenes del día de la venta, y la base no deja cambiarlos.
- **Auditoría y auditor:** la bitácora guarda los cambios del panel, los accesos denegados y la revisión de pagos. El auditor tiene su rol de solo lectura en la base y el servidor. Faltan los eventos de sesión, incluida la contraseña fallida de un usuario válido, y el panel del auditor.
- **Tienda:** búsqueda por código exacto, «Mis pedidos» con filtros, línea de tiempo y «Recibí mi pedido», carrito del visitante y validación de la tarjeta según su marca.
- **Pendientes del Sprint 2:** la recuperación de contraseña se probó con una bandeja real; la factura sigue esperando los datos fiscales del cliente.
- **Pruebas:** 536 pruebas del servidor, 136 del cliente y 292 de la base, todas bien. La prueba de seguridad pasa 60 de 61 casos y la regresión del flujo completo no encontró fallos.
- **Sprint Backlog:** 32 de 59 tareas terminadas y 33 de 102 puntos completos; 6 de 21 historias terminadas, 6 parciales y 9 pendientes.

Al 29/11 quedan cuatro días hasta la entrega. Lo que entre antes del 3/12 se actualiza en las secciones 5 a 7 y en este resumen.

## 2. Resumen de lo implementado

### 2.1 Vista general

El sistema sigue con la misma arquitectura: un cliente web en React, un servidor en Node.js con Express organizado por módulos y por capas (rutas, controlador, servicio y repositorio) y una base PostgreSQL que se arma desde cero con las migraciones. En este sprint se agregó el módulo `reportes` en el servidor y el esquema `reportes` en la base, y un tercer perfil de usuario, el auditor.

### 2.2 Panel administrativo

| Función | Qué hace | PR |
|---|---|---|
| Reportes | Menú de reportes, período obligatorio, filtros de cada reporte, tabla con formato de moneda y totales, gráfico y mensaje cuando no hay datos | #158, #162 |
| Reporte 1, ventas por cliente | Monto, pedidos, ticket promedio y última compra por cliente, con Top N y gráfico de barras | #166 |
| Reporte 5, matriz cliente x familia | Clientes en las filas, familias en las columnas y totales por fila y columna; el nombre del cliente queda fijo al deslizar la tabla | #164, #167 |
| Reporte 8, pedidos por estado | Cantidad, pagados, monto y horas promedio para llegar a cada estado | #168 (en revisión) |
| Pagos por confirmar | El servidor deja un SINPE pendiente con su comprobante; el administrador lo confirma, lo rechaza con un motivo o marca «Pago recibido» en contra entrega; la factura sale al confirmar | #159, #160 |
| Montos al editar un pedido pagado | El servidor calcula, sin guardar, el total actual y el nuevo, lo pagado, el crédito y lo que falta cobrar | #157 |
| Eliminar productos con historial | Un producto con ventas queda «eliminado» y su historial se conserva | #151 |

### 2.3 Tienda

| Función | Qué hace | PR |
|---|---|---|
| Búsqueda por código | Si lo que se busca es el código exacto de un producto, ese producto sale primero | #154 |
| Mis pedidos | Filtro por en tránsito, entregados o todos; línea de tiempo con la fecha de cada estado; «Recibí mi pedido» pasa un pedido en tránsito a entregado | #155, #156 |
| Carrito del visitante | Avisa que hay que iniciar sesión y, al entrar, agrega lo que eligió antes | #149, #150 |
| Tarjeta | Valida el número según su marca y lo muestra en grupos de 4 | #152, #153 |
| Recuperar la contraseña | El enlace llega a una bandeja real y un enlace usado se rechaza apenas se abre | #161 |

### 2.4 Seguridad

- **Tercer perfil, el auditor.** Solo lee la bitácora y los reportes. El servidor le responde 403 en todo lo demás y cada intento queda en la bitácora como acceso denegado. El propietario crea, lista y desactiva auditores; al desactivarlo se cierran sus sesiones (PR #165).
- **Reportes solo para administradores y auditores.** Sin sesión responden 401 y un cliente recibe 403.
- **Prueba de seguridad con sesiones reales.** El script `npm run prueba:seguridad` entra con las cuentas de prueba y recorre todas las rutas del servidor (PR #170).
- Se mantiene lo del Sprint 2: contraseñas con hash y política, sesiones con vencimiento, bloqueo después de 5 intentos fallidos y consultas parametrizadas.

### 2.5 Base de datos

| Migración | Qué agrega | Historia |
|---|---|---|
| 024 | Nombre, familia, costo y márgenes del día en cada línea del pedido, llenados y fijados por disparadores | HU-27 |
| 025 | Existencia mínima por producto, que reemplaza el umbral fijo de 2 unidades | HU-23, PB-29 |
| 026 | Bitácora con llave propia, correo opcional para intentos sin cuenta y categoría del evento | HU-28 |
| 027 | Especialización `admin.auditor` | HU-30 |
| 028 | Comprobante del pago, quién lo confirmó o rechazó, cuándo y el motivo | HU-32 |
| 029 | Vista base `reportes.v_lineas_venta`, de la que leen todos los reportes | HU-18 a HU-26 |

Los datos de prueba tienen 30 clientes y unos 200 pedidos de septiembre a noviembre, productos de todas las familias, un producto eliminado, uno desactivado y una familia con el margen cambiado después de tener ventas.

### 2.6 Reglas de negocio aplicadas

- Una venta cuenta en los reportes si su pedido no está cancelado, de cualquier canal, con el monto sin impuesto.
- Los reportes usan los datos guardados al vender, no los de hoy.
- El margen obtenido se calcula sobre el costo, igual que se configura.
- Un pago con SINPE, contra entrega o en efectivo no emite factura hasta que se confirma.
- Un producto entra en las alertas cuando sus existencias llegan a su existencia mínima.

### 2.7 Lo que no quedó completo y por qué

| Qué falta | Por qué | Tarea |
|---|---|---|
| Reportes 2, 3, 4 y 6 | Están en revisión en Jira pero no en `develop` | SCRUM-182 a SCRUM-184, SCRUM-192 |
| Reporte 10 | Por hacer (el reporte 7 ya está hecho, ver la sección 4.7) | SCRUM-191 |
| Exportar a CSV y Excel | En curso | SCRUM-177 |
| Eventos de sesión en la bitácora, incluida la contraseña fallida de un usuario válido | No está en `develop`; la prueba de seguridad lo marca como el único caso que falla | SCRUM-194 |
| Panel del auditor | Falta la pantalla; el servidor ya está | SCRUM-220 |
| Pantallas de HU-31 y HU-32 | El servidor ya está | SCRUM-222, SCRUM-225 |
| Datos fiscales y tarifas reales | El cliente todavía no los pasa | SCRUM-172, SCRUM-200 |
| PB-03, PB-04 y PB-33 | Verificación, formulario de contacto y existencias iniciales | SCRUM-202, SCRUM-201, SCRUM-199 |

### 2.8 Guía rápida para revisar el sistema

1. En `database`: `npm run db:up` y `npm run db:reset`.
2. En `apps/server`: `npm ci` y `npm run start`. En `apps/client`: `npm ci` y `npm run dev`.
3. Entrar con `admin@dchobbies.test` / `Admin123!`, `auditor@dchobbies.test` / `Auditor123!` o `cliente@correo.test` / `Cliente123!`.
4. El recorrido completo, paso por paso, está en `guion-demo.md`.

## 3. Cambios respecto al Sprint 2 y su justificación

### 3.1 Reportes elegidos

Los reportes 1 a 5 son obligatorios. De los electivos elegimos el 7, el 8 y el 10, y el 6 si sobraba tiempo:

| Reporte | Por qué |
|---|---|
| 7, inventario valorizado | Cubre el reporte de inventario del SRS (RF-45) y resuelve PB-29, la existencia mínima que pidió el cliente |
| 8, pedidos por estado | Usa el historial de estados que existe desde el Sprint 2 y le dice al negocio cuánto tarda en despachar. Usa los estados del sistema y muestra aparte cuántos están pagados, porque «pagado» es un estado del pago y no del pedido |
| 10, bitácora de pedidos | El profesor pidió controlar lo que hacen los empleados (13/10) y se apoya en la bitácora |
| 6, más vendidos (Could) | Ayuda a decidir qué reponer y qué liquidar |

No elegimos el 9 (clientes nuevos y recurrentes) porque el reporte 1 ya responde buena parte de esa pregunta y preferimos asegurar los obligatorios. El detalle de cada reporte está en `reportes-sprint-3.md`.

### 3.2 Estrategia de integridad histórica

Combinamos las dos opciones del PDF:

- **La línea del pedido guarda los datos de la venta:** el nombre del producto, la familia como texto, el costo total y dos márgenes (el que usó el motor de precios y el de la familia, para que un producto con margen propio no dé una diferencia falsa en el reporte 3). Los llena un disparador al confirmar el pedido o al agregar una línea, en todos los canales, y otro impide cambiarlos después.
- **Lo que tiene ventas no se borra físicamente:** un producto queda «eliminado» y una familia con productos no se puede borrar.

Las líneas anteriores a la migración 024 se llenaron con el costo del último ingreso de inventario antes de la venta, así que su costo y su margen son aproximados. Las pruebas de `23_integridad_historica.sql` cambian el costo, el margen, el nombre y el estado de productos y familias con ventas y comprueban que la venta no cambia.

### 3.3 Cambios de alcance

| Código | Cambio | Origen |
|---|---|---|
| S3-C01 | HU-15 se divide en una historia por reporte (HU-18 a HU-26) | PDF del Sprint 3 |
| S3-C02 | Integridad histórica (HU-27) | PDF del Sprint 3 § c) |
| S3-C03 | Bitácora con llave propia, intentos sin cuenta y categoría (HU-28) | PDF del Sprint 3 § b) |
| S3-C04 | Existencia mínima por producto (HU-23, PB-29) | Cliente |
| S3-C05 | El reporte 8 usa los estados del sistema | Equipo |
| S3-C06 | Fidelidad y descuentos pasan a trabajo futuro | Equipo; falta la escala del cliente |
| S3-C07 | Historial del cliente con filtros y «Recibí mi pedido» (HU-29) | Profesor, 13/10 |
| S3-C08 | Las existencias iniciales quedan como movimiento (PB-33) | Pendiente del Sprint 2 |
| S3-C09 | Perfil de auditor de solo lectura (HU-30) | Requerimiento extra del 26/11 |
| S3-C10 | Montos claros al editar un pedido pagado (HU-31) | Demo del Sprint 2, 10/11 |
| S3-C11 | Confirmar pagos con SINPE, efectivo y contra entrega (HU-32) | Demo del Sprint 2, 10/11 |

El requerimiento extra del 26/11 también hizo explícito que la contraseña fallida de un usuario válido quede en la bitácora. Ya estaba en HU-28, así que se agregó como criterio y no sumó puntos.

### 3.4 Cambios a la arquitectura

- Módulo `reportes` en el servidor: un catálogo de reportes donde cada uno declara sus filtros y su consulta; la ruta, la validación del período y el caso vacío son los mismos para todos.
- La pantalla de reportes es una sola y deduce las columnas, el formato y el gráfico de las filas que llegan, con ajustes por reporte.
- El rol `auditor` entra en la misma revisión de permisos de las rutas que ya usaban el administrador y el cliente.

## 4. Evidencia de las pruebas

### 4.1 Entorno y datos de prueba

Base reconstruida con `npm run db:reset`, con los datos de volumen de la sección 2.5, sobre `develop` al 29/11 (hasta el PR #166) más los PR abiertos que se nombran.

### 4.2 Pruebas automatizadas

| Suite | Resultado |
|---|---|
| Base de datos (`npm run db:test`) | 292 de 292 |
| Servidor (`npm test`) | 536 de 536 |
| Cliente | 136 de 136, más lint y build sin errores |

### 4.3 Prueba de seguridad

Detalle y capturas en `evidencias/seguridad/`. 60 de 61 casos bien: un cliente recibe 403 en el menú de reportes, en cada reporte y en la bitácora; el auditor recibe 403 en las 45 rutas del panel que no son bitácora ni reportes, y las 45 quedan en la bitácora; el bloqueo llega al quinto intento. Falla un caso: la contraseña incorrecta de un usuario válido no queda en la bitácora (SCRUM-194).

### 4.4 Prueba de regresión

Detalle y 18 capturas en `evidencias/regresion/`. El flujo completo de los sprints anteriores (importar el Excel, familias, productos, ingreso de mercancía, registro, carrito, pago rechazado y aprobado, factura, edición de un pedido pagado con crédito, en tránsito, «Recibí mi pedido», saldo a favor y la venta en los reportes) funcionó sin fallos. Encontró un problema: la pantalla de la bitácora no conoce los eventos de pagos y de auditores que guarda el servidor.

### 4.5 Verificación de totales contra SQL directo

Los reportes 2 y 3 de octubre de 2026 en pantalla, comparados con una consulta que suma directo las líneas de los pedidos (`pedidos.agrega` y `pedidos.pedido`), sin las vistas de los reportes, para que la comparación sea independiente. Base reconstruida con `npm run db:reset`, el 02/12/2026. Las salidas completas están en `evidencias/verificacion-totales/`.

**Reporte 2, ventas por familia:**

```sql
SET TIME ZONE 'America/Costa_Rica';
SELECT a.familia,
       sum(a.cantidad_solicitada)                               AS unidades,
       sum(round(a.cantidad_solicitada * a.precio_unitario, 2)) AS monto
FROM pedidos.agrega a
JOIN pedidos.pedido pe USING (correo_cliente, num_carrito)
WHERE pe.fecha_pedido_realizado >= '2026-10-01' AND pe.fecha_pedido_realizado < '2026-11-01'
  AND NOT EXISTS (SELECT 1 FROM reportes.v_estado_pedido e
                  WHERE e.correo_cliente = pe.correo_cliente AND e.num_carrito = pe.num_carrito
                    AND e.estado = 'cancelado')
GROUP BY a.familia
ORDER BY monto DESC;
```

| Familia | Unidades | Monto |
|---|---|---|
| Discos de vinilo | 79 | 3 895,25 |
| Coleccionables | 33 | 2 770,09 |
| Juegos de cartas (TCG) | 71 | 2 063,04 |
| Videojuegos | 21 | 1 605,60 |
| Juguetes | 31 | 1 551,81 |
| Funko Pop | 63 | 948,03 |
| **Total** | **298** | **12 833,82** |

![Reporte 2 de octubre de 2026 en pantalla](evidencias/verificacion-totales/reporte-2-pantalla.png)

**La pantalla y el SQL coinciden** en las seis familias y en el total, en unidades y en monto. Salida: `evidencias/verificacion-totales/reporte-2-sql.txt`.

**Reporte 3, margen por familia:**

```sql
SET TIME ZONE 'America/Costa_Rica';
SELECT a.familia,
       sum(round(a.cantidad_solicitada * a.precio_unitario, 2)) AS venta,
       sum(round(a.cantidad_solicitada * a.costo_unitario, 2))  AS costo,
       sum(round(a.cantidad_solicitada * a.precio_unitario, 2))
     - sum(round(a.cantidad_solicitada * a.costo_unitario, 2))  AS utilidad,
       round(100 * (sum(round(a.cantidad_solicitada * a.precio_unitario, 2))
                  - sum(round(a.cantidad_solicitada * a.costo_unitario, 2)))
                 / sum(round(a.cantidad_solicitada * a.costo_unitario, 2)), 2) AS margen_obtenido
FROM pedidos.agrega a
JOIN pedidos.pedido pe USING (correo_cliente, num_carrito)
WHERE pe.fecha_pedido_realizado >= '2026-10-01' AND pe.fecha_pedido_realizado < '2026-11-01'
  AND NOT EXISTS (SELECT 1 FROM reportes.v_estado_pedido e
                  WHERE e.correo_cliente = pe.correo_cliente AND e.num_carrito = pe.num_carrito
                    AND e.estado = 'cancelado')
GROUP BY a.familia
ORDER BY venta DESC;
```

| Familia | Venta | Costo | Utilidad | Margen obtenido |
|---|---|---|---|---|
| Discos de vinilo | 3 895,25 | 3 072,50 | 822,75 | 26,78 % |
| Coleccionables | 2 770,09 | 2 051,95 | 718,14 | 35,00 % |
| Juegos de cartas (TCG) | 2 063,04 | 1 629,60 | 433,44 | 26,60 % |
| Videojuegos | 1 605,60 | 1 338,00 | 267,60 | 20,00 % |
| Juguetes | 1 551,81 | 1 228,20 | 323,61 | 26,35 % |
| Funko Pop | 948,03 | 665,85 | 282,18 | 42,38 % |
| **Total** | **12 833,82** | **9 986,10** | **2 847,72** | **28,52 %** |

![Reporte 3 de octubre de 2026 en pantalla](evidencias/verificacion-totales/reporte-3-pantalla.png)

**La pantalla y el SQL coinciden** en las seis familias y en el total, en venta, costo, utilidad y margen obtenido. Salida: `evidencias/verificacion-totales/reporte-3-sql.txt`.

### 4.6 Prueba de integridad histórica

Con los reportes 2 y 3 de octubre de 2026 de la sección 4.5 como «antes», hicimos cuatro cambios desde el panel, como lo haría el administrador, y volvimos a pedir los mismos reportes:

| # | Cambio | Captura |
|---|---|---|
| 1 | **Familias** → «Discos de vinilo»: importación de 25 a **40 %** y margen de 30 a **60 %** | `cambio-1-familia.png` |
| 2 | **Productos** → JUG-002: costo de 16 a **99**, margen propio **5 %** y nombre «Rompecabezas RENOMBRADO» | `cambio-2-producto.png` |
| 3 | **Productos** → ANI-001: **desactivado** | `cambio-3-desactivar.png` |
| 4 | **Productos** → MTG-001: **eliminado**. Tenía siete líneas vendidas en octubre, así que queda como baja lógica y conserva su historial (C-28) | `cambio-4-eliminar.png` |

![Cambio 1: la familia con importación 40 % y margen 60 %](evidencias/integridad-historica/cambio-1-familia.png)

![Cambio 2: JUG-002 renombrado, con costo 99 y margen 5 %](evidencias/integridad-historica/cambio-2-producto.png)

![Cambio 3: ANI-001 descontinuado](evidencias/integridad-historica/cambio-3-desactivar.png)

![Cambio 4: MTG-001 ya no aparece en el panel](evidencias/integridad-historica/cambio-4-eliminar.png)

**Después de los cambios**, los dos reportes de octubre dan lo mismo que antes: Discos de vinilo sigue con margen configurado 30 % aunque hoy la familia tiene 60 %, y Juegos de cartas conserva las ventas y el costo de MTG-001.

![Reporte 2 de octubre después de los cambios](evidencias/integridad-historica/despues-reporte-2.png)

![Reporte 3 de octubre después de los cambios](evidencias/integridad-historica/despues-reporte-3.png)

Las respuestas de la API, guardadas antes y después (`antes-reporte-2.json`, `despues-reporte-2.json`, `antes-reporte-3.json` y `despues-reporte-3.json`), **son idénticas byte por byte**:

| Reporte | Huella SHA-256 antes y después | Total |
|---|---|---|
| 2, ventas por familia | `9C88DAD60FCD…` en los dos | 298 unidades · $12 833,82 |
| 3, margen por familia | `635BD20CEF57…` en los dos | venta $12 833,82 · costo $9 986,10 · margen 28,52 % |

La bitácora registró los cuatro cambios con quién y cuándo, con el valor anterior y el nuevo (`evidencias/integridad-historica/bitacora.txt`). El cambio 2 deja dos registros: uno del nombre y otro del precio.

| Hora | Evento | Registro | Antes → después |
|---|---|---|---|
| 18:18 | `parametro_modificado` | Discos de vinilo | margen 30 → 60, importación 25 → 40 |
| 18:22 | `producto_modificado` | JUG-002 | nombre «Rompecabezas 1000 piezas — mapa fantasía» → «Rompecabezas RENOMBRADO» |
| 18:22 | `parametro_modificado` | JUG-002 | costo 16 → 99, margen 30 → 5 |
| 18:25 | `estado_producto_cambiado` | ANI-001 | activo → descontinuado |
| 18:36 | `producto_eliminado` | MTG-001 | activo → eliminado |

Todos los hizo `admin@dchobbies.test`, con categoría `catalogo`. **La prueba pasa:** cambiar después de la venta el costo, el margen, la importación o el nombre de un producto o de su familia, desactivarlo o eliminarlo no cambia los reportes de un período pasado.

### 4.7 Reporte 7

El reporte 7 tiene dos partes: **«Inventario valorizado»** y **«Productos bajo su existencia mínima»**. Las existencias y el valor son los **de hoy**; las fechas solo llenan las unidades vendidas en el período, para ver qué inventario se mueve y cuál está quieto. Las capturas se tomaron con el período de octubre de 2026, **después** de la prueba de la sección 4.6, así que reflejan sus cambios: JUG-002 cuesta $99, ANI-001 está desactivado y MTG-001 eliminado. Evidencias en `evidencias/reporte-7/`.

**Inventario por familia.** Cada familia con sus productos, existencias, valor (existencias × costo unitario), unidades vendidas y cuántos productos están bajo su mínimo. Los números coinciden con una suma directa sobre `catalogo.producto` en las seis familias: 21 productos, 126 unidades, $3 506,85 y 276 unidades vendidas en octubre. TCG tiene 49 unidades vendidas y no las 71 de la sección 4.5 porque el inventario no incluye a MTG-001, que está eliminado, aunque sus ventas sí siguen en los reportes de ventas.

![Inventario valorizado por familia, con su gráfico](evidencias/reporte-7/por-familia.png)

**Una familia por producto.** Al abrir «Funko Pop», cada producto con su estado, existencias, existencia mínima, costo unitario, valor y lo vendido. Los totales son los de la fila de la familia (17 unidades, $181,70 y 63 vendidas), y el gráfico pasa a «Valor del inventario de la familia por producto».

![Inventario de Funko Pop por producto](evidencias/reporte-7/por-producto.png)

**Exportar.** El reporte por familia exportado a CSV y a Excel tiene las mismas seis filas, en el mismo orden, y el mismo total general que la pantalla, con el período, la moneda y la fecha de generación arriba. Los conteos salen como enteros y el valor como moneda.

![El reporte exportado a Excel](evidencias/reporte-7/exportar.png)

**Productos bajo su existencia mínima.** Los productos activos con las existencias en su mínimo o por debajo, los que más faltan primero. «Faltan 0» quiere decir que el producto está justo en su mínimo, que también es una alerta (C-31). Salieron los cinco que da la consulta directa; ANI-001 ya no aparece porque se desactivó.

![Productos bajo su existencia mínima](evidencias/reporte-7/bajo-minimo.png)

**Editar la existencia mínima.** El formulario «Editar producto» tiene el campo nuevo «Existencia mínima», con la ayuda «Avisa cuando las existencias lleguen a este número. 0 = sin aviso.». A FUN-005, con 5 unidades, le pusimos mínimo 10. La bitácora lo registró como `producto_modificado`, de `{"existenciaMinima": 2}` a `{"existenciaMinima": 10}`.

![El campo de existencia mínima en el formulario](evidencias/reporte-7/editar-minimo.png)

Después, FUN-005 aparece de primero en el reporte, con 5 existencias, mínimo 10 y faltan 5.

![FUN-005 aparece bajo su existencia mínima](evidencias/reporte-7/bajo-minimo-despues.png)

**Verificación de RF-45.** Las existencias de diez productos, leídas directo en `catalogo.producto`, son las mismas que muestra el reporte por producto (`evidencias/reporte-7/verificacion-rf45.txt`):

```sql
SELECT sku, nombre, categoria AS familia, stock, existencia_minima, estado
FROM catalogo.producto
WHERE estado <> 'eliminado'
ORDER BY categoria, sku
LIMIT 10;
```

| SKU | Familia | Existencias | Estado | En el reporte |
|---|---|---|---|---|
| ANI-001 | Coleccionables | 2 | descontinuado | 2 ✓ |
| ANI-002 | Coleccionables | 1 | descontinuado | 1 ✓ |
| VIN-001 | Discos de vinilo | 4 | activo | 4 ✓ |
| VIN-002 | Discos de vinilo | 3 | activo | 3 ✓ |
| VIN-003 | Discos de vinilo | 2 | activo | 2 ✓ |
| VIN-004 | Discos de vinilo | 3 | activo | 3 ✓ |
| VIN-005 | Discos de vinilo | 0 | activo | 0 ✓ |
| FUN-001 | Funko Pop | 2 | activo | 2 ✓ |
| FUN-002 | Funko Pop | 4 | activo | 4 ✓ |
| FUN-003 | Funko Pop | 0 | activo | 0 ✓ |

Los productos descontinuados sí entran en el inventario, porque lo que queda de ellos también tiene valor; solo los eliminados quedan fuera.

### 4.8 Otras evidencias

- Recuperación de contraseña con una bandeja real: `evidencias/acceso/recuperacion-de-contrasena/`.
- Pruebas funcionales de cada reporte (SCRUM-207): pendientes al 29/11.

## 5. Sprint Backlog del Sprint 3

Va completo en el PDF, desde `sprint-backlog-sprint-3.md`: el resumen por épica con el estado al 29/11 y las 59 tareas con su responsable, prioridad, fecha límite, dependencias y estado.

## 6. Product Backlog actualizado

Va en el PDF desde `product-backlog-sprint-3.md`, sección 3: todas las historias y elementos con su prioridad, estimación, sprint y estado. La justificación de lo que pasa a trabajo futuro está en la sección 4 de ese archivo.

## 7. Historias de usuario y criterios de aceptación

Va completo en el PDF desde `historias-de-usuario.md`: las 21 historias del sprint con sus criterios, estado y evidencia.

## 8. Retrospectiva

Va completa en el PDF desde `retrospectiva.md`.

## 9. Trabajo futuro

| Elemento | Por qué queda fuera |
|---|---|
| HU-13, descuentos por nivel (con PB-01, PB-13 y PB-25) | Es la funcionalidad nueva más grande que quedaba y falta que el cliente defina la escala; además cambiaría los montos justo cuando los reportes se tienen que verificar |
| PB-20 a PB-22, gestión de clientes en el panel | Los reportes 1 y 5 ya muestran cuánto compra cada cliente y en qué familias |
| PB-24, tablero de inicio | Los reportes cubren buena parte |
| PB-28, texto de términos | El texto lo tiene que dar el cliente |
| PB-32, carrito del administrador | Aporta poco; el administrador puede comprar con una cuenta de cliente |
| PB-07 a PB-15 | Fuera del alcance desde el SRS |

**Por confirmar con el cliente:** la cédula jurídica, la dirección y las tarifas reales; el correo del negocio para el formulario de contacto; los permisos del auditor; y si 2 unidades es un buen valor por defecto para la existencia mínima.
