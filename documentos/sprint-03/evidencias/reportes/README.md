# Pruebas funcionales de los reportes (SCRUM-207)

Prueba del 02/12 en el navegador, con la cuenta del propietario (`admin@dchobbies.test`), contra `develop` (hasta el PR #184) más el PR #185 del reporte 10, que todavía no está integrado. Se usó la base local con los pedidos de prueba de septiembre a diciembre de 2026 (211 pedidos). Capturas a 1366x800.

Cada reporte tiene su carpeta con las capturas y los dos archivos que bajan «Exportar CSV» y «Exportar Excel». Salvo que se diga otra cosa, el período es **del 1 al 30 de noviembre de 2026**. El caso sin datos usa **enero de 2026**, que no tiene pedidos.

## Resumen

| # | Reporte | Historia | Filtros probados | Gráfico | Sin datos | Exportación | Resultado |
|---|---|---|---|---|---|---|---|
| 1 | Ventas por cliente | HU-18 | Fechas, cliente, Top N (y un Top inválido) | Barras horizontales | Sí | CSV y Excel | Funciona |
| 2 | Ventas por familia | HU-19 | Fechas, familia, abrir una familia por producto | Pastel | Sí | CSV y Excel | Funciona |
| 3 | Margen por familia y por producto | HU-20 | Fechas, familia, producto, abrir una familia | Barras agrupadas | Sí | CSV y Excel | Funciona |
| 4 | Ventas por período | HU-21 | Fechas, día, semana y mes, familia, canal | Líneas | Sí | CSV y Excel | Funciona; el filtro de canal es difícil de usar (hallazgo 2) |
| 5 | Matriz cliente × familia | HU-22 | Fechas, cliente | Ninguno (es una tabla cruzada) | Sí | CSV y Excel | Funciona |
| 6 | Más vendidos y sin ventas | HU-26 | Fechas, familia, últimos 30 días | Barras horizontales del Top 10 | Sí, en los dos | CSV y Excel de los dos | Funciona; dice «Montos en dólares» sin tener montos (hallazgo 1) |
| 7 | Inventario valorizado | HU-23 | - | - | - | - | **No se probó:** SCRUM-189 no está en ninguna rama |
| 8 | Pedidos por estado | HU-24 | Fechas | Barras | Sí | CSV y Excel | Funciona |
| 10 | Bitácora de modificaciones de pedidos | HU-25 | Fechas, usuario | Ninguno | Sí | CSV y Excel | Funciona en el PR #185 |

En todos se revisó lo mismo: los montos salen en dólares con formato de moneda, el total general va al pie de la tabla, el caso sin datos muestra un mensaje y no un error, y el CSV y el Excel traen las mismas filas, en el mismo orden y con los mismos totales que la pantalla. Los dos archivos llevan arriba el título, el período, los filtros aplicados y la fecha en que se generaron.

## Cruces entre reportes

Con noviembre de 2026, comparando lo que responde cada reporte:

| Verificación | Resultado |
|---|---|
| Suma de los clientes del reporte 1 = total del reporte 4 | $15 452,47 en los dos |
| Totales de los reportes 1, 2, 3 (venta), 4 y 5 | Los cinco dan $15 452,47 |
| Total de cada fila del reporte 5 = total del cliente en el reporte 1 | 28 de 28 clientes |
| Total de cada columna del reporte 5 = monto de la familia en el reporte 2 | 7 de 7 familias |
| Participación del reporte 2 | Suma 100 % |
| Variación del reporte 4 = cálculo a mano con el período anterior | 29 de 29 días. Por mes: octubre +82,04 % ((12 833,82 − 7 049,94) / 7 049,94) y noviembre +20,4 % |
| Pedidos del reporte 8 = pedidos hechos en noviembre según la base | 91 en los dos |
| Filas del CSV del reporte 1 en el mismo orden que la pantalla | Sí |

El reporte 8 da un monto mayor ($19 329,57) porque cuenta todos los pedidos, incluidos los cancelados, y no solo las ventas.

Las nueve rutas (contando por separado «más vendidos» y «sin ventas») responden en menos de 0,02 s sobre todo el histórico. Es poco volumen (211 pedidos y 449 líneas), así que no alcanza para dar por probado RNF-03.

## Pruebas automáticas

Las pruebas de los reportes del servidor (`node --test modules/reportes/` en `apps/server`) se corrieron sobre una base temporal recién cargada con `npm run db:reset`: 38 de 38 en `develop` y 5 de 5 de `bitacora-de-pedidos.test.js` en el PR #185. Varias comparan el reporte con una consulta directa a la base o cambian el catálogo dentro de una transacción que se deshace, y `historias-de-usuario.md` las cita como evidencia.

## 1. Ventas por cliente (HU-18)

| Captura | Qué muestra |
|---|---|
| `1-filtros-calendario.png` | Los filtros: fechas con calendario, cliente y Top |
| `2-filtro-invalido.png` | Un Top de 0 no se manda: «El Top tiene que ser un número entero de 1 a 100.» |
| `3-filtros-top-5.png`, `4-resultado-top-5.png` | Con Top 5, solo los 5 clientes que más compraron, de mayor a menor, con su monto, pedidos, ticket promedio y última compra |
| `5-grafico-top-5.png` | El gráfico de barras horizontales con esos 5 |
| `6-resultado-noviembre.png` | Sin Top: los 28 clientes del mes y el gráfico con los 10 primeros |
| `7-filtro-cliente.png` | Filtrado por `cliente18@correo.test`: una sola fila |
| `8-sin-datos.png` | Enero de 2026: «No hay ventas entre el 01/01/2026 y el 31/01/2026.» |
| `ventas-por-cliente_2026-11-01_2026-11-30.csv` y `.xlsx` | Los 28 clientes de noviembre |

Con Top N, el total general sigue siendo el de todo el período ($15 452,47, 28 clientes) y no el de los N que se muestran. Así lo diseñó el servidor, para que el total coincida con los otros reportes.

| Criterio | Evidencia |
|---|---|
| Monto, pedidos, ticket promedio y última compra por cliente, de mayor a menor, con total general | `6-resultado-noviembre.png` |
| Con Top N, solo los N clientes y un gráfico de barras con ellos | `4-resultado-top-5.png`, `5-grafico-top-5.png` |
| Sin ventas en el rango, un mensaje y no un error | `8-sin-datos.png` |

## 2. Ventas por familia (HU-19)

| Captura | Qué muestra |
|---|---|
| `1-resultado.png` | 7 familias con unidades, monto y participación; el total general suma 100 % |
| `2-grafico-pastel.png` | El pastel de la participación; las familias más pequeñas se juntan en «Otros (2)» |
| `3-familia-abierta-por-producto.png` | «Discos de vinilo» abierta por producto (5 productos, $4 302,25), con el enlace «Todas las familias» para volver |
| `4-filtro-familia.png`, `5-resultado-filtro-familia.png` | Filtrado por «Juegos de cartas (TCG)» desde el formulario: 6 productos |
| `6-sin-datos.png` | Enero de 2026, con el mensaje |
| `ventas-por-familia_2026-11-01_2026-11-30.csv` y `.xlsx` | Las 7 familias |

| Criterio | Evidencia |
|---|---|
| Monto, unidades y participación por familia; los porcentajes suman 100 % | `1-resultado.png`, `2-grafico-pastel.png` |
| Los montos y las unidades coinciden con una consulta SQL directa | Le toca a SCRUM-208. Aquí solo se comprobó que el total es igual al de los reportes 1, 3, 4 y 5 |
| Un producto que cambió de familia sigue contando en la de cuando se vendió | Le toca a SCRUM-208 (integridad histórica) |

## 3. Margen por familia y por producto (HU-20)

| Captura | Qué muestra |
|---|---|
| `1-resultado.png` | Venta, costo, utilidad, margen obtenido, margen configurado y diferencia de cada familia, con el total general |
| `2-grafico-margen.png` | Barras agrupadas: margen obtenido y configurado de cada familia |
| `3-familia-abierta-por-producto.png` | «Discos de vinilo» abierta por producto |
| `4-filtro-producto.png`, `5-resultado-filtro-producto.png` | Filtrado por el producto `YGO-001`: una fila, 25 % obtenido y 25 % configurado |
| `6-sin-datos.png` | Enero de 2026, con el mensaje |
| `margen-por-familia_2026-11-01_2026-11-30.csv` y `.xlsx` | Las 7 familias |

| Criterio | Evidencia |
|---|---|
| Venta, costo, utilidad, margen obtenido, configurado y diferencia por familia, y se puede abrir cada familia por producto | `1-resultado.png`, `3-familia-abierta-por-producto.png` |
| El margen configurado y el costo son los del momento de la venta | Le toca a SCRUM-208 (integridad histórica) |
| La venta, el costo y la utilidad coinciden con una consulta SQL directa | Le toca a SCRUM-208 |

## 4. Ventas por período (HU-21)

| Captura | Qué muestra |
|---|---|
| `1-resultado-por-dia.png` | Noviembre por día: 30 filas con el monto, los pedidos y la variación; el primer día dice «—» |
| `2-grafico-lineas.png` | El gráfico de líneas de la evolución |
| `3-filtro-agrupacion.png`, `4-resultado-por-semana.png` | De septiembre a noviembre agrupado por semana: 14 filas |
| `5-resultado-por-mes.png` | Por mes: septiembre $7 049,94, octubre $12 833,82 (+82,04 %) y noviembre $15 452,47 (+20,4 %) |
| `6-filtro-familia.png` | Solo «Funko Pop», por día. Después de un día sin ventas la variación dice «—», y un día sin ventas después de uno con ventas dice −100 % |
| `7-sin-datos.png` | Enero de 2026, con el mensaje |
| `8-filtro-canal-whatsapp.png` | Filtrado por el canal `whatsapp`, por mes |
| `9-filtro-canal-invalido.png` | Con el canal «tienda» sale el error del servidor en lugar del reporte (hallazgo 2) |
| `ventas-por-periodo_2026-11-01_2026-11-30.csv` y `.xlsx` | Noviembre por día; el archivo dice «Agrupar: Por día» |

| Criterio | Evidencia |
|---|---|
| Monto de cada período, su variación respecto al anterior y un gráfico de líneas, por día, semana o mes | `1-resultado-por-dia.png`, `2-grafico-lineas.png`, `4-resultado-por-semana.png`, `5-resultado-por-mes.png` |
| Sin un período anterior con ventas, la variación es «—» y no un error ni infinito | `1-resultado-por-dia.png` (primer día), `5-resultado-por-mes.png` (septiembre), `6-filtro-familia.png` (después de los días en $0,00) |

## 5. Matriz cliente × familia (HU-22)

| Captura | Qué muestra |
|---|---|
| `1-resultado.png` | Una fila por cliente, una columna por familia, el total de cada fila y, al pie, el de cada columna |
| `2-tabla-deslizada-columna-fija.png` | La tabla deslizada hasta el final: el nombre del cliente se queda fijo a la izquierda |
| `3-filtro-cliente.png` | Filtrado por `cliente18@correo.test`: una fila |
| `4-sin-datos.png` | Enero de 2026, con el mensaje |
| `matriz-cliente-familia_2026-11-01_2026-11-30.csv` y `.xlsx` | Los 28 clientes por las 7 familias, con los totales |

| Criterio | Evidencia |
|---|---|
| Una fila por cliente, una columna por familia, el monto de cada celda y los totales por fila y por columna | `1-resultado.png`, `2-tabla-deslizada-columna-fija.png` |
| Cada fila coincide con el reporte 1 y cada columna con el reporte 2 | Ver «Cruces entre reportes»: 28 de 28 filas y 7 de 7 columnas |

## 6. Productos más vendidos y sin ventas (HU-26)

| Captura | Qué muestra |
|---|---|
| `1-mas-vendidos.png` | El Top 10 por unidades y el Top 10 por monto en una sola tabla (16 productos, porque varios están en las dos listas), con el lugar en cada una |
| `2-grafico-top-10.png` | Las barras de los 10 más vendidos por unidades |
| `3-mas-vendidos-sin-datos.png` | Enero de 2026, con el mensaje |
| `4-sin-ventas-ultimos-30-dias.png` | «Productos sin ventas» del 2/11 al 2/12, o sea, los últimos 30 días: 195 productos activos |
| `5-sin-ventas-filtro-familia-sin-datos.png` | Solo «Funko Pop»: «Todos los productos activos se vendieron al menos una vez entre el 02/11/2026 y el 02/12/2026.» |
| `productos-mas-vendidos_2026-11-01_2026-11-30.csv` y `.xlsx` | Los 16 productos |
| `productos-sin-ventas_2026-11-02_2026-12-02.csv` y `.xlsx` | Los 195 productos |

Los X días se eligen con el período: «sin ventas en los últimos 30 días» es el período que termina hoy y empieza 30 días antes. En esta base las columnas «Última venta» y «Días sin vender» salen en «—» en todas las filas: los productos activos que tienen ventas se vendieron el 2/12, dentro del período, y los productos de prueba que se vendieron antes están descontinuados, así que el reporte no los cuenta.

| Criterio | Evidencia |
|---|---|
| El Top 10 por unidades y el Top 10 por monto del período | `1-mas-vendidos.png`, `2-grafico-top-10.png` |
| Los productos activos sin ventas en los últimos X días | `4-sin-ventas-ultimos-30-dias.png` |

## 7. Inventario valorizado (HU-23)

No se probó. SCRUM-189 está en curso y no hay código del reporte en ninguna rama. La pantalla ya sabe mostrarlo, porque `apps/client/src/utils/reportes.js` ya tiene su gráfico de barras del valor por familia. Falta la ruta del servidor.

## 8. Pedidos por estado (HU-24)

| Captura | Qué muestra |
|---|---|
| `1-resultado.png` | Los seis estados con la cantidad de pedidos, cuántos están pagados, el monto y las horas promedio desde el estado anterior; el total general es de 91 pedidos, 81 pagados |
| `2-grafico-barras.png` | Las barras de pedidos por estado |
| `3-sin-datos.png` | Enero de 2026: «No hay pedidos hechos entre el 01/01/2026 y el 31/01/2026.» |
| `pedidos-por-estado_2026-11-01_2026-11-30.csv` y `.xlsx` | Los seis estados |

| Criterio | Evidencia |
|---|---|
| Cantidad y monto por estado y tiempo promedio de colocado a procesado, de procesado a en tránsito y de en tránsito a entregado | `1-resultado.png`: 10,6 h, 19,7 h y 49,6 h |
| Los tiempos coinciden con las fechas del historial de un pedido | Prueba automática «en la base: los conteos, el monto y los tiempos coinciden con el historial de cada pedido» (PR #168). No se repitió a mano |

## 10. Bitácora de modificaciones de pedidos (HU-25)

Está en el PR #185, que todavía no se integra a `develop`.

| Captura | Qué muestra |
|---|---|
| `1-resultado.png` | Del 1/9 al 2/12: los 20 cambios a pedidos, con la fecha, el pedido, el cliente, quién lo hizo, el cambio y el valor anterior y el nuevo |
| `2-filtro-usuario.png`, `3-resultado-filtro-empleado.png` | Filtrado por `empleado@dchobbies.test`: solo sus 3 cambios. En los tres bajó la cantidad de una línea, por ejemplo `FUN-004` de 4 a 3 en el pedido 2 de `cliente21@correo.test` |
| `4-tabla-deslizada-valor-nuevo.png` | La misma tabla deslizada para ver la columna «Valor nuevo» (hallazgo 3) |
| `5-sin-datos-usuario.png` | Con `auditor@dchobbies.test`: «auditor@dchobbies.test no modificó pedidos entre el 01/09/2026 y el 02/12/2026.» |
| `bitacora-de-pedidos_2026-09-01_2026-12-02.csv` y `.xlsx` | Los 3 cambios del empleado; el archivo dice «Usuario: empleado@dchobbies.test» |

| Criterio | Evidencia |
|---|---|
| Si un empleado cambió la cantidad de una línea, se ve el pedido, el empleado, la fecha, el valor anterior y el nuevo | `3-resultado-filtro-empleado.png`, `4-tabla-deslizada-valor-nuevo.png` |
| Filtrado por un usuario, solo salen sus cambios | `3-resultado-filtro-empleado.png`, `5-sin-datos-usuario.png` |

## Hallazgos

| # | Hallazgo | Qué hacer |
|---|---|---|
| 1 | «Productos sin ventas» dice «Montos en dólares (USD)» en pantalla y en los archivos, aunque no tiene montos. Cuando la columna `ultimaVenta` viene vacía en todas las filas, `apps/client/src/utils/reportes.js` la toma como moneda porque su nombre contiene «venta» | Fijar `formatos: { ultimaVenta: 'fecha-hora' }` en `PRESENTACIONES['productos-sin-ventas']` |
| 2 | El filtro «Canal» del reporte 4 es un cuadro de texto vacío, sin pista de qué escribir. Si se escribe un canal que no existe, sale el error del servidor en lugar del reporte, y «Reintentar» repite la misma consulta | Que sea una lista con los cinco canales, como la de familia |
| 3 | En la bitácora de pedidos, a 1366 px de ancho hay que deslizar la tabla para ver «Valor nuevo», y el valor anterior y el nuevo se parten en muchas líneas | Revisarlo en el PR #185 antes de integrarlo |
| 4 | Los datos de prueba tienen dos familias de videojuegos: «Videojuegos», de los pedidos de prueba, y «Video Juegos», del catálogo del cliente. Las dos salen en los reportes 2, 3 y 5 | No es un error de los reportes; se resuelve cuando las semillas usen solo las familias del negocio |
| 5 | Dos pruebas de la base suponen los datos de `npm run db:reset` y fallan con los de `npm run db:cliente`, donde los productos de prueba que se vendieron están descontinuados: «HU-19 en la base: un producto que cambia de familia…» y «HU-26 en la base: la lista sin ventas cambia con el período…». Además, «HU-20 en la base: cambiar hoy el margen o el costo…» falló una vez al correr todas juntas y pasó en las tres corridas siguientes; parece un choque entre pruebas que cambian el catálogo al mismo tiempo | Que esas pruebas se salten, como ya lo hacen sin datos de volumen, cuando no encuentran los productos que necesitan, y revisar la que falló una vez |

## Hallazgos resueltos

Prueba del 02/12 en Chrome, a 1366 px, con la cuenta del propietario y los datos de `npm run db:reset`. Capturas en `hallazgos-resueltos/`.

| # | Qué cambió | Captura |
|---|---|---|
| 1 | «Productos sin ventas» ya no dice «Montos en dólares» ni en pantalla ni en los archivos: «Última venta» se muestra como fecha aunque venga vacía en todas las filas | `4-sin-ventas-sin-montos.jpg`, `5-sin-ventas-ultima-venta-como-fecha.jpg` |
| 2 | El filtro «Canal» del reporte 4 es una lista con los cinco canales y «Todos los canales». Un canal que no existe en la URL se ignora en vez de dar error, y el archivo exportado dice el nombre del canal («Canal: WhatsApp») | `1-canal-como-lista.jpg`, `2-ventas-por-periodo-whatsapp.jpg`, `3-canal-invalido-en-la-url-se-ignora.jpg` |
| 5 | Las pruebas del servidor que cambian el catálogo dentro de su transacción esperan su turno con un candado de la base, y las que necesitan datos de prueba se saltan si no los encuentran. Pasan tres veces seguidas con `db:reset` y dos con `db:cliente` | - |

Con WhatsApp, de septiembre a noviembre, el reporte da $836,94 (3 pedidos), $1 516,12 (9) y $600,06 (5), lo mismo que una suma directa sobre `reportes.v_lineas_venta` filtrada por ese canal.
