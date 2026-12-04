# Historias de usuario y criterios de aceptación del Sprint 3

Estado al 3 de diciembre de 2026 (entrega)

Estas son las historias del Sprint 3 con el mismo formato del Sprint 2: historia, épica, requerimientos, puntos, criterios en formato Gherkin, estado y evidencia. Los criterios salen de `product-backlog-sprint-3.md`.

El estado es el de `develop` al 3/12, con todos los PR del sprint integrados (hasta el #201).

Los reportes (HU-18 a HU-26) se actualizaron el 2/12 con la prueba funcional en el navegador (SCRUM-207), contra `develop` hasta el PR #184 más el PR #185 del reporte 10. Las capturas, los archivos exportados y los cruces entre reportes están en `evidencias/reportes/`.

El 2/12, después de integrar los PR #185 a #196, se actualizaron HU-23, HU-25, PB-03, PB-04 y PB-33 y la tabla de lo que falta.

**Cómo leer las tablas:**

- **Cumplido:** el criterio se cumple y la evidencia de la fila lo respalda. **Parcial:** funciona solo una parte, y la nota dice qué falta. **Pendiente:** no se hizo o no está en `develop`.
- **Captura:** archivo dentro de `documentos/sprint-03/evidencias/`.
- **Prueba:** nombre de una prueba automatizada del servidor o de la base (`database/pruebas/`).

## Resumen

De las 21 historias, 19 quedaron terminadas (84 de 102 puntos) y 2 parciales, ninguna pendiente. De los 53 criterios, 52 están cumplidos, 1 parcial y ninguno pendiente.

| Historia | Puntos | Estado | Criterios cumplidos | Falta |
|---|---|---|---|---|
| HU-18 - Reporte 1, ventas por cliente | 5 | Terminada | 3 de 3 | |
| HU-19 - Reporte 2, ventas por familia | 3 | Terminada | 3 de 3 | |
| HU-20 - Reporte 3, margen por familia y producto | 8 | Terminada | 3 de 3 | |
| HU-21 - Reporte 4, ventas por período | 5 | Terminada | 2 de 2 | |
| HU-22 - Reporte 5, matriz cliente x familia | 5 | Terminada | 2 de 2 | |
| HU-23 - Reporte 7, inventario valorizado | 5 | Terminada | 2 de 2 | |
| HU-24 - Reporte 8, pedidos por estado | 5 | Terminada | 2 de 2 | |
| HU-25 - Reporte 10, bitácora de pedidos | 3 | Terminada | 2 de 2 | |
| HU-26 - Reporte 6, más vendidos y sin movimiento | 3 | Terminada | 2 de 2 | |
| HU-27 - Integridad histórica de las ventas | 8 | Terminada | 3 de 3 | |
| HU-28 - Logs de auditoría | 5 | Terminada | 6 de 6 | |
| HU-29 - Historial y seguimiento de pedidos del cliente | 5 | Terminada | 3 de 3 | |
| HU-30 - Perfil de auditor | 5 | Parcial | 5 de 5 | La confirmación del cliente (SCRUM-217) |
| HU-31 - Montos claros al editar un pedido pagado | 3 | Terminada | 4 de 4 | |
| HU-32 - Confirmar los pagos con SINPE, efectivo y contra entrega | 5 | Terminada | 5 de 5 | |
| HU-02 - Iniciar sesión con permisos por rol (cont.) | 5 | Terminada | 1 de 1 | |
| HU-12 - Confirmar el pedido, pagar y facturar (cont.) | 13 | Parcial | 0 de 1 | SCRUM-172 y SCRUM-200 |
| HU-06 - Búsqueda y filtrado de productos | 5 | Terminada | 1 de 1 | |
| PB-03 - Pedidos activos simultáneos sin límite | 2 | Terminada | 1 de 1 | |
| PB-04 - Canal de contacto al correo del negocio | 2 | Terminada | 1 de 1 | |
| PB-33 - Existencias iniciales como movimiento | 2 | Terminada | 1 de 1 | |

## HU-18 - Reporte de ventas por cliente (reporte 1) · Terminada

Como administrador, quiero ver cuánto me compró cada cliente, cuántos pedidos hizo, su ticket promedio y su última compra, para saber quiénes generan más ventas y con qué frecuencia compran. · EP-06 · RF-46, RF-47 · 5 puntos

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por cliente el monto total, la cantidad de pedidos, el ticket promedio y la fecha de su última compra, ordenados de mayor a menor monto, con el total general | Cumplido | Prueba «HU-18: el reporte de ventas por cliente responde las filas y los totales del período», «HU-18 en la base: cada cliente y el total son sumas directas sobre v_lineas_venta». Captura `regresion/16-venta-en-reportes.png` (PR #170) y `reportes/1-ventas-por-cliente/6-resultado-noviembre.png`: los 28 clientes de noviembre suman $15 452,47, lo mismo que el total del reporte 4. Servidor en el PR #166 y pantalla en el PR #162. |
| Dado que indico un Top N<br>Cuando consulto el reporte<br>Entonces solo veo los N clientes que más compraron y un gráfico de barras con ellos | Cumplido | Prueba «HU-18 en la base: el Top recorta las filas pero no los totales, y el filtro de cliente deja solo el suyo». Captura `reportes/1-ventas-por-cliente/4-resultado-top-5.png` y `5-grafico-top-5.png`. Un Top de 0 no se manda y dice el rango válido (`2-filtro-invalido.png`). |
| Dado que no hay ventas en el rango elegido<br>Cuando consulto el reporte<br>Entonces veo un mensaje que lo dice, no un error ni una tabla vacía | Cumplido | Prueba «HU-18: sin ventas responde la tabla vacía con el mensaje», «sin datos el reporte responde la lista vacía con un mensaje, no un error». Captura `reportes/1-ventas-por-cliente/8-sin-datos.png`. |

## HU-19 - Reporte de ventas por familia de productos (reporte 2) · Terminada

Como administrador, quiero ver cuánto vendió cada familia y qué porcentaje representa del total, para saber cómo se distribuyen mis ventas entre cartas, videojuegos, LEGO y las demás familias. · EP-06 · RF-44, RF-47 · 3 puntos

Servidor en el PR #175 y pantalla con el pastel en el PR #184. Capturas en `reportes/2-ventas-por-familia/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por familia el monto vendido, las unidades y el porcentaje de participación, y los porcentajes suman 100 % | Cumplido | Captura `reportes/2-ventas-por-familia/1-resultado.png` y `2-grafico-pastel.png`: 7 familias que suman 100 %. Al abrir una familia sale por producto (`3-familia-abierta-por-producto.png`). Prueba «HU-19 en la base: una familia se abre por producto y sus productos suman lo mismo que ella». |
| Dado el resultado del reporte<br>Cuando lo comparo con una consulta SQL directa sobre los pedidos del período<br>Entonces los montos y las unidades coinciden | Cumplido | Prueba «HU-19 en la base: montos y unidades son sumas directas y la participación suma 100». En la prueba funcional, cada familia coincide con su columna de la matriz del reporte 5 (7 de 7). La verificación con la salida de las dos consultas queda en SCRUM-208. |
| Dado un producto que se cambió de familia después de venderse<br>Cuando consulto un período anterior al cambio<br>Entonces su venta sigue contando en la familia que tenía al venderse | Cumplido | Prueba «HU-19 en la base: un producto que cambia de familia después de venderse sigue contando en la que tenía», que además renombra la familia de destino, y la prueba SQL «Renombrar la familia no cambia la venta: conserva el nombre viejo» (`23_integridad_historica.sql`). |

## HU-20 - Reporte de margen por familia y por producto (reporte 3) · Terminada

Como administrador, quiero ver la venta, el costo, la utilidad y el margen real de cada familia y de cada producto, comparado con el margen que configuré, para saber si lo que gano es lo que esperaba. · EP-06 · RF-44 · 8 puntos · Depende de HU-27

Servidor en el PR #176 y pantalla con las barras agrupadas en el PR #184. Capturas en `reportes/3-margen-por-familia/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por familia la venta, el costo, la utilidad, el margen obtenido, el margen configurado y la diferencia, y puedo abrir cada familia para verlo por producto | Cumplido | Captura `reportes/3-margen-por-familia/1-resultado.png`, `2-grafico-margen.png` y `3-familia-abierta-por-producto.png`. También se filtra por producto (`5-resultado-filtro-producto.png`). Prueba «HU-20 en la base: al abrir una familia sale una fila por producto con los mismos totales». |
| Dado que cambié el margen de una familia después de tener ventas<br>Cuando consulto un período anterior al cambio<br>Entonces el margen configurado y el costo son los que había al momento de cada venta | Cumplido | Prueba «HU-20 en la base: cambiar hoy el margen o el costo no cambia un período pasado», «HU-20 en la base: el margen configurado es el que tenía la familia en cada período» (Funko Pop sube de 40 % a 45 % el 15/10 en los datos de prueba). Cada línea guarda `costo_unitario`, `margen_aplicado` y `margen_familia` (migración 024). |
| Dado el resultado del reporte<br>Cuando lo comparo con una consulta SQL directa<br>Entonces la venta, el costo y la utilidad coinciden | Cumplido | Prueba «HU-20 en la base: venta, costo y utilidad son sumas de las líneas y el margen se calcula sobre el costo». La venta total coincide con la de los reportes 1, 2, 4 y 5 ($15 452,47 en noviembre). La verificación con la salida de las dos consultas queda en SCRUM-208. |

## HU-21 - Reporte de ventas por período (reporte 4) · Terminada

Como administrador, quiero ver mis ventas agrupadas por día, semana o mes y cuánto cambiaron respecto al período anterior, para ver cómo evoluciona el negocio. · EP-06 · RF-47 · 5 puntos

Servidor en el PR #177 y el gráfico de líneas en la pantalla de reportes (PR #162). Capturas en `reportes/4-ventas-por-periodo/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas y una agrupación (día, semana o mes)<br>Cuando consulto el reporte<br>Entonces veo el monto vendido de cada período, su variación porcentual respecto al anterior y un gráfico de líneas | Cumplido | Captura `reportes/4-ventas-por-periodo/1-resultado-por-dia.png`, `2-grafico-lineas.png`, `4-resultado-por-semana.png` y `5-resultado-por-mes.png` (octubre +82,04 % y noviembre +20,4 %, iguales al cálculo a mano). Prueba «HU-21 en la base: un mes por fila, con la variación calculada a mano y el total igual al de los otros reportes», «HU-21 en la base: las semanas van de lunes a domingo y los filtros reducen el total». |
| Dado el primer período del rango<br>Cuando no hay un período anterior con ventas<br>Entonces la variación aparece como "-" y no como error ni como infinito | Cumplido | Captura `reportes/4-ventas-por-periodo/5-resultado-por-mes.png` (septiembre) y `6-filtro-familia.png`, donde el día después de uno sin ventas también dice «—». Prueba «HU-21 en la base: los días sin ventas salen en 0 y el siguiente no divide entre cero». |

## HU-22 - Matriz cliente x familia (reporte 5) · Terminada

Como administrador, quiero una tabla con mis clientes en las filas y las familias en las columnas con lo que compró cada uno, para saber qué le interesa a cada cliente. · EP-06 · 5 puntos

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo una fila por cliente, una columna por familia y el monto en cada celda, con el total de cada fila y de cada columna | Cumplido | Prueba «HU-22: una fila por cliente, una columna por familia y los totales que calculó la base», «HU-22: sin ventas en el período responde la tabla vacía con un mensaje». Servidor en el PR #164. En la pantalla, el cliente va primero y su columna queda fija al deslizar la tabla (PR #167). Captura `reportes/5-matriz-cliente-familia/1-resultado.png` y `2-tabla-deslizada-columna-fija.png`. |
| Dado el resultado del reporte<br>Cuando sumo una fila o una columna<br>Entonces coincide con el total de ese cliente en el reporte 1 o de esa familia en el reporte 2 | Cumplido | En noviembre, el total de cada fila es igual al del cliente en el reporte 1 (28 de 28) y el de cada columna al de la familia en el reporte 2 (7 de 7); ver «Cruces entre reportes» en `reportes/README.md`. Prueba «HU-22 en la base: las celdas y los totales de la matriz son sumas directas sobre v_lineas_venta». |

## HU-23 - Inventario valorizado y alertas de reposición (reporte 7, electivo) · Terminada

Como administrador, quiero ver cuánto vale mi inventario por producto y por familia y qué productos están por debajo de su existencia mínima, para decidir qué reponer. · EP-06 · RF-45, PB-29 · 5 puntos

Todo está en el PR #195 (SCRUM-189). La verificación está en la § 4.7 de `documento-sprint-3.md` y las capturas en `reporte-7/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que consulto el reporte<br>Cuando se carga<br>Entonces veo por producto y por familia las existencias, el costo unitario y el valor (existencias x costo), con el total general | Cumplido | Captura `reporte-7/por-familia.png`: seis familias, 21 productos, 126 unidades y $3 506,85, igual que la suma directa sobre `catalogo.producto`. Captura `reporte-7/por-producto.png`: Funko Pop abierta por producto, con los totales de la familia. Captura `reporte-7/exportar.png`: el Excel trae las mismas filas y el mismo total. Las existencias de diez productos coinciden con la consulta directa de `reporte-7/verificacion-rf45.txt` (RF-45). Pruebas «HU-23 en la base: cada familia suma el valor, las existencias y lo vendido de sus productos» y «HU-23 en la base: una familia se abre por producto con las existencias de catalogo.producto (RF-45)». |
| Dado que un producto tiene una existencia mínima de 5 y quedan 3 unidades<br>Cuando consulto las alertas de reposición<br>Entonces aparece en la lista con cuántas unidades le faltan | Cumplido | La existencia mínima por producto ya existe (migración 025, prueba SQL `24_existencia_minima.sql`) y las alertas del panel la usan. Captura `regresion/04-ingreso-de-mercancia.png` (PR #170): al reponer, el producto sale de las alertas. Captura `reporte-7/bajo-minimo.png`: la lista del reporte con cuántas unidades le faltan a cada producto, los que más faltan primero. Captura `reporte-7/editar-minimo.png` y `reporte-7/bajo-minimo-despues.png`: a FUN-005, con 5 unidades, se le puso mínimo 10 desde «Editar producto» y aparece de primero con faltan 5. Prueba «HU-23 en la base: bajo mínimo son los activos con el stock en su mínimo o por debajo». |

## HU-24 - Pedidos por estado (reporte 8, electivo) · Terminada

Como administrador, quiero ver cuántos pedidos y cuánto monto hay en cada estado y cuánto tardan en promedio entre estados, para saber si estoy despachando a tiempo. · EP-06 · 5 puntos

Todo está en el PR #168. Capturas en `reportes/8-pedidos-por-estado/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por estado la cantidad de pedidos y el monto, y el tiempo promedio de colocado a procesado, de procesado a en tránsito y de en tránsito a entregado | Cumplido | Prueba «devuelve las filas y los totales de la base con el periodo que se pidio», «sin pedidos en el periodo el mensaje habla de pedidos y no de ventas». Muestra los seis estados, cuántos están pagados, el monto y las horas promedio desde el estado anterior. Incluye los pedidos cancelados. Captura `reportes/8-pedidos-por-estado/1-resultado.png` y `2-grafico-barras.png`: 91 pedidos en noviembre, los mismos que cuenta la base. |
| Dado un pedido de prueba con fechas conocidas en su historial<br>Cuando consulto el reporte<br>Entonces los tiempos coinciden con esas fechas | Cumplido | Prueba «en la base: los conteos, el monto y los tiempos coinciden con el historial de cada pedido», que los recalcula directamente desde `pedidos.historial_estado`. Contra los datos de volumen: 206 pedidos, 183 pagados y $44 589,23, igual que el conteo directo. |

## HU-25 - Bitácora de modificaciones de pedidos (reporte 10, electivo) · Terminada

Como administrador, quiero ver qué pedidos se modificaron, quién lo hizo, cuándo y qué cambió, para controlar lo que hacen los empleados. · EP-06 · RF-52 · 3 puntos

Todo está en el PR #185 (SCRUM-191), integrado a `develop` el 2/12. El reporte lee la bitácora, donde cada cambio de un pedido queda con la línea anterior y la nueva. Capturas en `reportes/10-bitacora-de-pedidos/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que un empleado cambió la cantidad de una línea de un pedido<br>Cuando consulto el reporte del período<br>Entonces veo el pedido, el empleado, la fecha, el valor anterior y el nuevo | Cumplido | Captura `reportes/10-bitacora-de-pedidos/3-resultado-filtro-empleado.png` y `4-tabla-deslizada-valor-nuevo.png`: `empleado@dchobbies.test` bajó `FUN-004` de 4 a 3 unidades en el pedido 2 de `cliente21@correo.test` el 19/9. Prueba «en la base: cada cambio de un administrador sale con su usuario, fecha y valores». |
| Dado que filtro por un usuario<br>Cuando consulto el reporte<br>Entonces solo veo los cambios que hizo ese usuario | Cumplido | Captura `reportes/10-bitacora-de-pedidos/3-resultado-filtro-empleado.png` (3 de los 20 cambios del período) y `5-sin-datos-usuario.png` (un usuario sin cambios recibe un mensaje). Prueba «pasa el usuario en minúsculas y devuelve los cambios de la base». |

## HU-26 - Productos más vendidos y sin movimiento (reporte 6, electivo) · Terminada

Como administrador, quiero ver los 10 productos que más vendo y los que no se venden desde hace un tiempo, para decidir qué reponer y qué liquidar. · EP-06 · 3 puntos · Could

Servidor y pantalla en el PR #178 (SCRUM-192). Son dos reportes del menú, «Productos más vendidos» y «Productos sin ventas». Capturas en `reportes/6-productos-mas-vendidos-y-sin-ventas/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo el Top 10 por unidades y el Top 10 por monto | Cumplido | Captura `reportes/6-productos-mas-vendidos-y-sin-ventas/1-mas-vendidos.png` y `2-grafico-top-10.png`: los dos Top 10 en una tabla, con el lugar de cada producto en cada lista. Prueba «HU-26 en la base: el Top 10 por unidades y por monto coincide con una consulta directa». |
| Dado que indico X días<br>Cuando consulto los productos sin movimiento<br>Entonces veo los productos activos que no tienen ventas en los últimos X días | Cumplido | Los X días se eligen con el período: termina hoy y empieza X días antes. Captura `reportes/6-productos-mas-vendidos-y-sin-ventas/4-sin-ventas-ultimos-30-dias.png` (últimos 30 días) y `5-sin-ventas-filtro-familia-sin-datos.png` (mensaje cuando todos se vendieron). Prueba «HU-26 en la base: la lista sin ventas cambia con el período y no trae productos vendidos en él». |

## HU-27 - Integridad histórica de las ventas · Terminada

Como administrador, quiero que los reportes de períodos pasados no cambien aunque después modifique, desactive o elimine un producto o una familia, para poder confiar en los números de mi negocio. · EP-06 · PDF del Sprint 3 § c) · 8 puntos

Se resolvió en la base (migración 024): un disparador llena el nombre, la familia, el costo y los márgenes de cada línea al confirmar el pedido o al agregarle una línea, y otro impide cambiarlos después. Así no depende de que el servidor se acuerde de hacerlo.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que se confirma un pedido o se registra una venta manual<br>Cuando se guardan sus líneas<br>Entonces cada línea guarda el nombre del producto, su familia, el precio, el costo y el margen configurado de ese momento | Cumplido | Prueba SQL «La venta guarda nombre, familia, costo y márgenes del día» (`23_integridad_historica.sql`) y las de `21_datos_de_venta.sql`. |
| Dado un reporte de un mes pasado<br>Cuando cambio el costo o el margen de una familia, o elimino o desactivo un producto, y vuelvo a consultar ese mes<br>Entonces el reporte da exactamente lo mismo | Cumplido | Prueba SQL «Cambiar importación y margen de la familia no cambia la venta», «Descontinuar el producto no cambia la venta», «Eliminar el producto (baja lógica) no cambia la venta ni la saca de la vista base». Captura `regresion/16-venta-en-reportes.png` (PR #170): el reporte cuenta la venta con el precio sin impuesto guardado al vender. |
| Dado que una familia o un producto tiene ventas<br>Cuando intento eliminarlo<br>Entonces no se borra físicamente: la familia no se puede eliminar y el producto queda "eliminado" con su historial | Cumplido | Prueba SQL «Un producto con ventas no se puede borrar físicamente», «Una familia con productos no se puede borrar», y la baja lógica del PR #151 (`19_producto_eliminado.sql`). |

## HU-28 - Logs de auditoría · Terminada

Como propietario del negocio, quiero que las actividades importantes del sistema queden registradas, para saber quién hizo qué y cuándo si algo sale mal. · EP-07 · RF-52, PDF del Sprint 3 § b), requerimiento extra del 26/11 · 5 puntos

Desde el Sprint 2 la bitácora guarda los cambios del panel y los accesos denegados. En el Sprint 3 se sumaron las sesiones (SCRUM-194, PR #179) y los cobros, las facturas y los cambios del catálogo que faltaban (SCRUM-195, PR #180). También se agregaron los filtros de la pantalla por categoría, usuario y fechas (SCRUM-196, PR #186). La migración 026 guarda el correo escrito en un intento sin cuenta y la categoría de cada evento. Probado en el navegador el 2/12; capturas en `bitacora/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que alguien inicia sesión, cierra sesión, falla la contraseña o queda bloqueado<br>Cuando consulto la bitácora<br>Entonces veo el evento con el correo usado y la fecha, aunque el correo no exista en el sistema | Cumplido | Capturas `bitacora/2-sesiones.jpg`, `bitacora/3-intentos-bloqueo-y-durante-el-bloqueo.jpg` y `bitacora/4-correo-sin-cuenta.jpg` (el correo sin cuenta sale marcado «Sin cuenta»). Pruebas «HU-28: entrar y salir quedan en la bitácora con el rol y la IP» y «HU-28 en la base: un intento sin cuenta se guarda con su correo, la IP y la categoría sesión». |
| Dado que alguien intenta entrar con el correo de una cuenta que existe y una contraseña incorrecta<br>Cuando un administrador o el auditor consulta la bitácora<br>Entonces ve el evento «inicio de sesión fallido» con el correo de esa cuenta, la fecha y la hora y el motivo «contraseña incorrecta», separado de los intentos con correos que no tienen cuenta | Cumplido | Capturas `bitacora/2-sesiones.jpg` y `bitacora/3-intentos-bloqueo-y-durante-el-bloqueo.jpg`; el correo sin cuenta tiene su propio motivo (`bitacora/4-correo-sin-cuenta.jpg`). La prueba de seguridad repetida el 2/12 lo encuentra (`seguridad/6-resultado-prueba-de-seguridad-2-12.txt`, parte 3, 79 de 79). Prueba «HU-28: la contraseña incorrecta de un usuario válido queda en la bitácora con su correo, la IP y el motivo». |
| Dado ese mismo intento fallido<br>Cuando el servidor le responde a quien intentó entrar<br>Entonces recibe el mismo mensaje «credenciales inválidas» de siempre y la respuesta tarda lo mismo exista o no la cuenta, y la contraseña que escribió no se guarda en ninguna parte, ni siquiera con hash | Cumplido | El mismo «Correo o contraseña incorrectos.» con o sin cuenta (`bitacora/1-contrasena-incorrecta-mismo-mensaje.jpg`). La bitácora se guarda sin esperarla. Prueba «HU-28: la respuesta no espera a que se guarde la bitácora». Prueba «HU-28: un correo sin cuenta y una cuenta sin acceso tienen su propio motivo y responden lo mismo». La contraseña no aparece (prueba de seguridad, parte 3). |
| Dado que una cuenta llega a 5 intentos fallidos y queda bloqueada<br>Cuando consulto la bitácora<br>Entonces veo cada intento fallido y el bloqueo, y también los intentos que llegaron mientras estaba bloqueada | Cumplido | Captura `bitacora/3-intentos-bloqueo-y-durante-el-bloqueo.jpg`: cinco intentos con «Contraseña incorrecta», «Inicio de sesión bloqueado» por 10 minutos y el intento con el motivo «Intentó mientras estaba bloqueado». Prueba «HU-28: el intento que llega al máximo registra el bloqueo, y los que siguen van aparte». |
| Dado que se procesa un pago (aprobado, rechazado, contra entrega o con crédito)<br>Cuando consulto la bitácora<br>Entonces veo el pago con su pedido, monto, resultado y fecha | Cumplido | Capturas `bitacora/5-pagos-y-factura.jpg` y `bitacora/6-cobros-aprobado-rechazado-y-pendientes.jpg`: tarjeta aprobada, tarjeta rechazada (con su motivo, aunque la compra se revierta), contra entrega, efectivo y su confirmación, y la factura. El crédito no tiene captura: prueba «HU-28: con crédito parcial quedan en la bitácora los dos cobros, el del crédito y el de la tarjeta». |
| Dado que un administrador crea, modifica o elimina productos, familias, inventario, pedidos o empleados<br>Cuando consulto la bitácora<br>Entonces veo quién lo hizo, cuándo y el valor anterior y nuevo, y puedo filtrar por categoría, usuario y fechas | Cumplido | Captura `bitacora/7-catalogo-por-usuario.jpg`: filtro por categoría y usuario, con la familia y el producto nuevos y el cambio de nombre con el valor anterior y el nuevo. La pantalla conoce todos los eventos del servidor (SCRUM-196). Pruebas «HU-28: crear un producto lo publica para la bitácora con quién lo creó» y «HU-28: crear y eliminar una familia quedan para la bitácora con quién lo hizo». |

## HU-29 - Historial y seguimiento de pedidos del cliente · Terminada

Como cliente, quiero ver el historial de mis pedidos filtrado por los que vienen en camino y los que ya recibí, seguir el estado de cada uno y avisar cuando me llegó, para no tener que preguntar por mensaje. · EP-03 · Profesor, 13/10 · 5 puntos

Servidor en el PR #155 y pantalla en el PR #156.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que tengo pedidos en varios estados<br>Cuando filtro por "En tránsito" o "Entregados"<br>Entonces solo veo los pedidos que están en ese estado | Cumplido | Prueba «el filtro por estado le llega al repositorio y sin filtro salen todos», «un estado que no existe o repetido responde 400». |
| Dado que abro uno de mis pedidos<br>Cuando lo consulto<br>Entonces veo cada estado por el que pasó con su fecha | Cumplido | Prueba «el detalle trae el historial con sus fechas y si se puede confirmar que llego». Captura `regresion/14-recibi-mi-pedido.png` (PR #170). |
| Dado que mi pedido está en tránsito<br>Cuando confirmo "Recibí mi pedido"<br>Entonces el pedido pasa a "entregado", queda en su historial y ya no puedo volver a confirmarlo | Cumplido | Prueba «recibi mi pedido pasa a entregado, queda en el historial y en la bitacora», «confirmar dos veces no cambia nada la segunda vez». Captura `regresion/14-recibi-mi-pedido.png`. |

## HU-30 - Perfil de auditor · Parcial

Como propietario del negocio, quiero darle a una persona una cuenta de auditor que pueda revisar lo que pasa en el sistema sin poder cambiar nada, para que alguien de afuera controle las operaciones sin riesgo de que modifique datos. · EP-07 · RF-50, RF-52, requerimiento extra del 26/11 · 5 puntos

Base en el PR #164 (migración 027), servidor en el PR #165 y panel del auditor en SCRUM-220. Los permisos siguen la propuesta de solo lectura de `matriz-permisos.md` § 5 mientras el cliente los confirma (SCRUM-217).

El panel del auditor entró en el PR #190. Desde el PR #201, la sección «Configuración» del panel, donde el propietario administra los auditores, se llama «Cuentas y bitácora»; las capturas son de antes del cambio.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que soy el propietario<br>Cuando creo una cuenta de auditor con nombre, correo y contraseña (con la misma política de contraseñas)<br>Entonces el auditor puede iniciar sesión, y la creación queda en la bitácora | Cumplido | Prueba «el propietario crea un auditor con la contraseña guardada como hash y queda en la bitácora», «la cuenta del auditor sigue la política de contraseñas y no repite un correo». Formulario en Configuración → Auditores (SCRUM-220). Capturas en `evidencias/auditor/`: `2-crear-auditor.png`, `3-auditor-creado.png` y el registro «Auditor creado» en `10-menu-de-la-cuenta.png`. |
| Dado que soy auditor<br>Cuando entro al sistema<br>Entonces veo un panel de solo lectura con la bitácora y los reportes, con sus filtros y su exportación, y sin botones para crear, editar, eliminar ni cambiar estados | Cumplido | Panel en `/auditoria` con `AuditorRoute`: solo «Bitácora» y «Reportes», con sus filtros y la exportación (SCRUM-220). Una ruta del administrador escrita a mano lo devuelve a su panel. Capturas en `evidencias/auditor/`: `7-panel-del-auditor-bitacora.png`, `8-panel-del-auditor-reporte.png`, `9-panel-del-auditor-exportar.png`. |
| Dado que soy auditor<br>Cuando intento cualquier acción que cambia datos (por ejemplo editar un producto o cambiar el estado de un pedido), aunque escriba la ruta a mano<br>Entonces el servidor responde 403 y el intento queda en la bitácora como acceso denegado | Cumplido | Prueba de seguridad del 29/11 con sesiones reales: 403 en las 45 rutas del panel que no son bitácora ni reportes, y 45 registros de acceso denegado. Captura `seguridad/1-resultado-prueba-de-seguridad.txt` y `seguridad/2-bitacora-accesos-denegados-del-auditor.png` (PR #170). Prueba «el auditor recibe 403 en todo lo del panel que no sea leer la bitácora y los reportes». |
| Dado que soy auditor<br>Cuando intento usar el carrito, comprar, importar el Excel o administrar cuentas<br>Entonces el sistema no me lo permite | Cumplido | En la misma prueba: 403 en el carrito, en `POST /api/pedidos/`, en `POST /api/admin/importaciones` y en las rutas de empleados y auditores. |
| Dado que el propietario desactiva la cuenta del auditor<br>Cuando el auditor intenta entrar o usar una sesión abierta<br>Entonces ya no puede, y la cuenta no se borra para conservar lo que consultó | Cumplido | Prueba «desactivar un auditor cierra sus sesiones; un correo que no es auditor no se encuentra». Botón «Desactivar» en Configuración → Auditores (SCRUM-220). Capturas en `evidencias/auditor/`: `4-desactivar-auditor.png`, `5-auditor-desactivado.png`, `6-auditor-desactivado-no-entra.png`. |

## HU-31 - Montos claros al editar un pedido pagado · Terminada

Como administrador, quiero ver cuánto se pagó, cuánto crédito se le da al cliente y cuánto falta por cobrar antes de agregar o quitar productos de un pedido ya pagado, para no equivocarme con el dinero del cliente. · EP-03 · Demo del Sprint 2 (10/11) · 3 puntos

El servidor calcula todos los montos sin guardar nada (vista previa, PR #157) y los diálogos del panel los muestran antes de confirmar (SCRUM-222). Antes, el diálogo de quitar decía que lo cobrado quedaba como crédito sin decir cuánto (captura `regresion/11-quitar-linea-pagada.png`, PR #170). Cambiar la cantidad ahora también pasa por un diálogo. Capturas en `evidencias/montos-edicion-pedido/`.

Al probarla salieron dos mejoras que quedaron en el backlog de Jira, fuera del sprint: registrar el cobro de la diferencia de un pedido ya pagado (SCRUM-229) y guardar en la línea el precio con impuesto que se cobró, para quitar un centavo de diferencia con algunos productos (SCRUM-230). No cambian los criterios de esta historia.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado un pedido pagado<br>Cuando abro el diálogo para quitar un producto, bajar su cantidad o reemplazarlo<br>Entonces antes de confirmar veo el monto pagado, el total actual, el total nuevo y el crédito exacto que va a quedar a favor del cliente, que puede ser $0.00 | Cumplido | Diálogos de quitar, cambiar la cantidad y reemplazar (SCRUM-222). Capturas `montos-edicion-pedido/4-quitar-linea-no-cobrada-credito-cero.png` (quitar una línea agregada después y no cobrada: crédito $0.00), `6-quitar-linea-pagada-credito.png`, `7-cambiar-cantidad-montos.png` y `8-reemplazar-montos.png`. Prueba del cliente «con algo pagado el diálogo muestra el crédito aunque sea cero». |
| Dado un pedido pagado<br>Cuando abro el diálogo para agregar un producto o subir su cantidad<br>Entonces antes de confirmar veo el monto pagado, el total nuevo y la diferencia que queda por cobrar | Cumplido | Diálogo de agregar (SCRUM-222); subir la cantidad usa el mismo diálogo de cambiar la cantidad. Captura `montos-edicion-pedido/2-agregar-montos.png`. |
| Dado que confirmo el cambio<br>Cuando se guarda<br>Entonces el aviso dice el crédito otorgado o el monto por cobrar con los mismos números del diálogo, y el detalle del pedido muestra en todo momento «pagado», «crédito otorgado» y «por cobrar» | Cumplido | El aviso repite los montos que el servidor devuelve al guardar, que salen de la misma cuenta que la vista previa, y el detalle muestra siempre «Pagado», «Crédito otorgado» y «Por cobrar», también en cero (SCRUM-222). Capturas `montos-edicion-pedido/1-detalle-pagado-credito-por-cobrar.png`, `3-agregar-aviso.png` y `5-quitar-aviso.png`. Prueba del cliente «el aviso de éxito repite los montos del cambio». |
| Dado un pedido que no está pagado<br>Cuando lo edito<br>Entonces el diálogo solo muestra el total actual y el nuevo, sin hablar de crédito | Cumplido | La vista previa no da crédito si el pedido no se pagó (prueba «nunca se acredita más de lo cobrado ni hay crédito si el pedido no se pagó»), y sin nada pagado el diálogo solo muestra el total actual y el nuevo (SCRUM-222). Captura `montos-edicion-pedido/9-pedido-sin-pagar-solo-totales.png`. Prueba del cliente «sin nada pagado el diálogo solo muestra los totales, sin hablar de crédito». |

## HU-32 - Confirmar los pagos con SINPE Móvil, efectivo y contra entrega · Terminada

Como administrador, quiero registrar el comprobante de un pago con SINPE Móvil y confirmar cuándo recibí el dinero en efectivo o contra entrega, para no despachar un pedido que todavía no se pagó. · EP-05 · PB-11, RF-41, RF-69, demo del Sprint 2 (10/11) · 5 puntos

Base en el PR #159 (migración 028), servidor en el PR #160 y cliente web en el PR #196 (SCRUM-225), que va sobre los PR #191 y #192. Las capturas están en `confirmacion-de-pagos/`.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que pago con SINPE Móvil en la tienda<br>Cuando confirmo la compra<br>Entonces el sistema me pide el número de comprobante de la transferencia, el pedido queda con el pago «por confirmar» y lo veo así en «Mis pedidos» | Cumplido | Capturas `confirmacion-de-pagos/01` a `06`: el checkout pide el comprobante, la confirmación dice «Pago por confirmar» y «Mis pedidos» lo muestra en la lista y en el detalle, con el comprobante. Prueba del cliente «pago: SINPE Móvil pide el comprobante, de 4 a 50 letras, números o guiones como el servidor». |
| Dado un pago con SINPE Móvil por confirmar<br>Cuando el administrador revisa el comprobante en el detalle del pedido y confirma que recibió el dinero<br>Entonces el pago pasa a aprobado, se emite la factura y queda en la bitácora quién lo confirmó y cuándo | Cumplido | Capturas `confirmacion-de-pagos/08` a `12`: «Confirmar pago» en el detalle del pedido, el pago aprobado con quién lo confirmó y cuándo, la factura emitida y la factura que ve el cliente. Prueba «confirmar un SINPE lo deja aprobado con quién lo hizo y emite la factura», «un pago ya revisado no se revisa otra vez y nada cambia». |
| Dado que el comprobante no coincide o el dinero no llegó<br>Cuando el administrador rechaza el pago con un motivo<br>Entonces el pago queda rechazado, el pedido no se despacha y el motivo queda en la bitácora | Cumplido | Capturas `confirmacion-de-pagos/13` a `16`: «Rechazar pago» pide el motivo, el pago queda rechazado con el motivo, el pedido sigue sin despachar y el cliente ve el motivo. Prueba «rechazar pide el motivo y lo deja en el pago, sin factura». |
| Dado un pedido contra entrega o una venta manual en efectivo<br>Cuando el administrador marca «Pago recibido» con el monto recibido<br>Entonces el pago pasa a aprobado, se emite la factura y queda en la bitácora | Cumplido | Captura `confirmacion-de-pagos/17`: «Pago recibido» en un pedido contra entrega. El monto recibido es el del pago: el servidor no acepta otro, así que el diálogo lo muestra y no lo pide. Prueba «"Pago recibido" en contra entrega usa la misma confirmación y emite su factura». La venta manual con SINPE también pide el comprobante (captura `20`). |
| Dado el listado de pedidos del panel<br>Cuando filtro por pago «por confirmar»<br>Entonces veo solo los pedidos que todavía esperan la confirmación de su pago | Cumplido | Captura `confirmacion-de-pagos/07`: el filtro «Pago por confirmar» del listado. Prueba «el listado del panel filtra los pedidos con pagos por confirmar». |

## HU-02 - Iniciar sesión con permisos por rol (continuación) · Terminada

Como usuario del sistema, quiero iniciar sesión con mi cuenta, para acceder únicamente a las funciones que corresponden a mi rol. · EP-07 · RF-49 a RF-54, RNF-10 · 5 puntos (vienen del Sprint 1)

En el Sprint 2 quedaron cumplidos 5 de sus 6 criterios. Solo faltaba el de la recuperación con una bandeja real.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que olvidé mi contraseña<br>Cuando solicito recuperarla<br>Entonces recibo un enlace de un solo uso con vencimiento | Cumplido | Probado el 29/11 con una cuenta de Gmail (SCRUM-197): el correo llega a la bandeja de entrada, el enlace cambia la contraseña y un enlace usado se rechaza apenas se abre (PR #161). Capturas en `acceso/recuperacion-de-contrasena/`. Prueba «RF-54: el enlace sirve una vez, cambia la contraseña y cierra las sesiones», «al abrir el enlace se sabe si sirve, y revisarlo no lo gasta». |

## HU-12 - Confirmar el pedido, pagar y facturar (continuación) · Parcial

Como cliente, quiero confirmar mi pedido, pagarlo y recibir la factura, para completar mi compra. · EP-05 · RF-37 a RF-41 · 13 puntos (vienen del Sprint 2)

En el Sprint 2 quedaron cumplidos 4 de sus 5 criterios. La compra completa se volvió a probar en la regresión del 29/11 (capturas `regresion/08-pago-rechazado.png` a `regresion/10-factura.png`, PR #170).

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado un pedido pagado<br>Cuando consulto su factura<br>Entonces contiene los datos fiscales de la sociedad y mi cédula | Parcial | Captura `regresion/10-factura.png`. Prueba «RF-41: con el pago aprobado se emite la factura con el emisor y la cédula del cliente». La cédula jurídica y la dirección del negocio siguen en «POR DEFINIR»: el cliente todavía no pasa los datos (SCRUM-172) y no se han cargado (SCRUM-200). |

## HU-06 - Búsqueda y filtrado de productos · Terminada

Como cliente, quiero buscar productos por nombre o código y filtrarlos, para encontrar rápido lo que quiero. · EP-02 · RF-10 · 5 puntos

Casi toda la historia entró en el Sprint 2 (PR #107). Faltaba buscar por el código exacto.

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que escribo el código de un producto en el buscador<br>Cuando busco<br>Entonces ese producto sale primero, aunque su nombre no tenga el código y sin importar mayúsculas | Cumplido | PR #154. Prueba «buscar por el codigo exacto pone ese producto de primero, sin importar mayusculas», «si lo que buscaron no es un codigo exacto el orden queda igual». Paso 6 del guion de la demo. Sin captura. |

## PB-03 - Pedidos activos simultáneos sin límite · Terminada

Como cliente, quiero tener varios pedidos activos a la vez, para no esperar a que llegue uno para hacer otro. · RF-29 · 2 puntos

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que tengo un pedido activo<br>Cuando hago otros cuatro pedidos seguidos<br>Entonces el sistema los acepta todos sin rechazo | Cumplido | PR #189 (SCRUM-202). El sistema no tiene ningún límite desde el Sprint 2. Capturas en `pedidos/pedidos-activos-sin-limite/`: `1-compra-1-confirmada.png` a `5-compra-5-confirmada.png`, cinco compras seguidas del mismo cliente con los pedidos anteriores todavía activos, y `6-mis-pedidos.png` y `7-panel-pedidos-del-cliente.png` con todos colocados a la vez. Prueba «RF-29, RN-12: el mismo cliente confirma cinco pedidos seguidos sin que ninguno se rechace por tener pedidos activos». |

## PB-04 - Canal de contacto al correo del negocio · Terminada

Como cliente, quiero mandarle un mensaje a la tienda desde la página, para hacer una consulta sin salir del sitio. · RF-56 · 2 puntos

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que lleno el formulario de contacto<br>Cuando lo envío<br>Entonces el mensaje llega al correo del negocio | Cumplido | PR #188 (SCRUM-201): página `/contacto`, con enlace en el pie de página, y `POST /api/contacto`, pública y con límite de envíos. Prueba «PB-04: un mensaje de la tienda llega al correo del negocio con los datos de quien escribió» (con un transporte de correo simulado) y «POST /api/contacto es pública: 202 al enviar, 400 con los campos y 429 al pasar el límite». El correo de destino se configura con `CORREO_DEL_NEGOCIO`; mientras no esté el correo real del negocio (SCRUM-172), llega al de `SMTP_USUARIO`. |

## PB-33 - Existencias iniciales como movimiento · Terminada

Como administrador, quiero que las existencias con que creo un producto queden en el historial de inventario, para que el historial y el inventario valorizado expliquen todas las unidades del producto. · 2 puntos

| Criterio | Estado | Evidencia y notas |
|---|---|---|
| Dado que creo un producto con 5 unidades<br>Cuando consulto su historial de movimientos<br>Entonces aparece un ingreso inicial de 5 unidades con su costo, la fecha y quién lo creó | Cumplido | PR #187 (SCRUM-199): al crear el producto, las existencias entran como un ingreso «Existencias iniciales» del historial, en la misma transacción. Prueba «PB-33: crear un producto con 5 unidades deja un ingreso inicial de 5 y el stock cuadra con el historial», que revisa la cantidad, el costo unitario y el administrador que lo creó; la fecha la pone la base. Prueba «PB-33: un producto creado sin existencias no deja movimientos». |

## Criterios ajustados por decisiones

| Historia | Ajuste | Decisión |
|---|---|---|
| HU-30 | Los permisos del auditor siguen la propuesta de solo lectura de `matriz-permisos.md` § 5 hasta que el cliente los confirme | Equipo, 27/11 (SCRUM-217) |
| HU-24 | El reporte cuenta también los pedidos cancelados y dice cuántos de cada estado están pagados | Equipo, 29/11 (PR #168) |
| HU-27 | Los datos de la venta los guarda la base con un disparador, no el servidor | Equipo, decisiones del Sprint 3 (SCRUM-171) |

## Lo que falta para cerrar las historias

| Historia | Falta | Tarea |
|---|---|---|
| HU-30 | Confirmación de los permisos por el cliente | SCRUM-217 |
| HU-12 | Datos fiscales del negocio | SCRUM-172 y SCRUM-200 |
