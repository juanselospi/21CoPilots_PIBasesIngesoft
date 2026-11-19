# Sprint Backlog sprint 3

**Sprint:** 11 de noviembre - 4 de diciembre de 2026

**Fecha:** 19 de noviembre de 2026

**Meta del sprint:** cerrar el proyecto. Que el administrador pueda analizar el negocio con los 5 reportes obligatorios y 4 electivos (con filtros, gráficos y exportación), que las ventas viejas no cambien aunque después se modifique o se borre un producto o una familia, que lo importante (inicios de sesión, pagos y cambios en el panel) quede en la bitácora y que todo el ciclo funcione junto sin romper nada de los sprints anteriores.

Lo manejamos igual que en los sprints anteriores: cada historia es una épica en Jira y la partimos en tareas por capa ([BD] base de datos, [BE] servidor, [FE] cliente web, [Docs] documentación). Cada tarea tiene responsable, fecha límite, prioridad y sus dependencias. Una rama por tarea y un PR a `develop`.

El alcance sale del PDF del Sprint 3 ("Reportes de negocio y cierre del sistema"). Como el PDF pide terminar lo pendiente antes de meter cosas nuevas, también entran las historias que quedaron a medias en el Sprint 2 y unos pendientes pequeños del backlog.

Las claves de este documento (E1 a E8 para las épicas y S3-01 a S3-47 para las tareas) son provisionales; cuando lo carguemos en Jira las cambiamos por las claves SCRUM. Por ahora todas las tareas están en "Por hacer", menos S3-01, que es esta entrega.

## 1. Resumen por historia

Puntos de historia en escala Fibonacci. Cada reporte es una historia, porque el PDF pide historias de usuario y criterios de aceptación por reporte. Las historias que quedaron parciales en el Sprint 2 (HU-02 y HU-12) vuelven a contar con su estimación original, igual que hicimos con HU-02 y HU-03 en el Sprint 2. Fundaciones y Cierre no llevan puntos.

| Épica | Historia | Pts | Tareas | Nota |
|---|---|---|---|---|
| E1 | Fundaciones del Sprint 3: decisiones, datos de prueba y módulo base de reportes | - | 8 | Filtros, gráficos, exportación, casos vacíos y acceso solo de administrador |
| E2 | HU-27 Integridad histórica de las ventas | 8 | 3 | Nueva; PDF sección c) |
| E3 | HU-18 a HU-22 Reportes obligatorios | 26 | 7 | Nuevas; reportes 1 a 5 del PDF |
| E4 | HU-23 a HU-26 Reportes electivos | 16 | 5 | Nuevas; reportes 7, 8, 10 y 6 del PDF |
| E5 | HU-28 Logs de auditoría | 5 | 4 | Nueva; PDF sección b) |
| E6 | HU-02, HU-12, HU-06, PB-03, PB-04 y PB-33 Pendientes de los sprints anteriores | 29 | 6 | HU-02 5 + HU-12 13 + HU-06 5 + PB-03 2 + PB-04 2 + PB-33 2 |
| E7 | HU-29 Historial y seguimiento de pedidos del cliente | 5 | 2 | Nueva; profe, 13/10 |
| E8 | Cierre del Sprint 3: pruebas, documentación, manual y entrega final | - | 12 | |
| | **Total** | **89** | **47** | |

## 2. Prioridades y fechas clave

Must = lo pidel PDF del Sprint 3 o algo que lo pide depende de eso. Should = lo pidió el cliente o el profe, pero el sprint se puede aprobar sin eso. Could = si sobra tiempo.

Las fechas aplican lo que acordamos en la retrospectiva del Sprint 2: decidir el modelo al inicio, pedirle los datos al cliente desde el principio, integrar a mitad del sprint y respetar el congelamiento. La entrega sugerida es el jueves 3 de diciembre y el sprint cierra el viernes 4.

| Fecha | Qué tiene que estar |
|---|---|
| Jue 19 nov | Documentos de la lección asincrónica (S3-01), reunión de decisiones (S3-02) y solicitud de datos al cliente (S3-03) |
| Dom 22 nov | Migraciones 024 (integridad histórica), 025 (existencia mínima) y 026 (bitácora) integradas en `develop` |
| Lun 23 nov | Datos de prueba con volumen, vista base de las ventas y módulo de reportes en el servidor |
| Jue 26 nov | Integración a mitad del sprint: los 5 reportes obligatorios funcionando de punta a punta en `develop`, con gráficos |
| Sáb 28 nov | Reportes electivos, exportación y auditoría integrados |
| Dom 29 nov | Se congelan funcionalidades, solo correcciones |
| Lun 30 nov | Diagrama ER, DDL y guía de instalación finales |
| Mar 1 dic | Demo interna con todo el equipo y evidencias de pruebas |
| Mié 2 dic | Documento del Sprint 3, historias de usuario, backlogs, matriz y retrospectiva final |
| Jue 3 dic | Entrega final y demo en vivo |
| Vie 4 dic | Cierre del sprint en Jira |

| Integrante | Tareas asignadas |
|---|---|
| Juan Loaiza | 13 |
| Joaquín Rodríguez | 13 |
| Jeferson Marín | 11 |
| Agustín Soto | 10 |

En el Sprint 2 Jeferson tuvo 28 tareas, casi el doble que los demás. En este sprint repartimos mejor el servidor: Joaquín hace la matriz cliente x familia y el inventario valorizado, Juan el historial del cliente y los pedidos por estado, y Agustín la exportación, la bitácora de pedidos, el formulario de contacto y las existencias iniciales, de punta a punta.

## 3. Tareas del sprint

Las tareas van ordenadas por fecha límite dentro de cada épica. "Depende de" indica qué tarea tiene que estar terminada antes (en Jira, "is blocked by").

### E1 - Fundaciones del Sprint 3: decisiones, datos de prueba y módulo base de reportes

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-01 | [Docs] Lección asincrónica del 17/11: Sprint Backlog, Product Backlog, matriz de trazabilidad, roles y reportes | Juan Loaiza | Must | 19 nov | - |
| S3-02 | [Docs] Reunión de decisiones del Sprint 3 y registro en `cambios-siguiente-sprint.md`: estrategia de integridad histórica, reportes electivos, eventos de auditoría y existencia mínima por producto | Joaquín Rodríguez | Must | 19 nov | - |
| S3-03 | [Docs] Pedir al cliente los datos pendientes: cédula jurídica y dirección del negocio, tarifas reales de envío y correo del negocio | Joaquín Rodríguez | Must | 19 nov | - |
| S3-04 | [BD] Datos de prueba con volumen: al menos 30 clientes y 200 pedidos repartidos en 3 meses (septiembre a noviembre), productos de todas las familias, un producto eliminado y otro desactivado, y una familia con costo o margen cambiado después de tener ventas | Joaquín Rodríguez | Must | 23 nov | S3-09 |
| S3-05 | [BD] Vista base de las líneas de venta (datos al momento de la venta, estado vigente, sin pedidos cancelados) e índices por fecha para los reportes | Joaquín Rodríguez | Must | 23 nov | S3-09 |
| S3-06 | [BE] Módulo de reportes en el servidor: rutas solo para administradores, rango de fechas obligatorio, filtros por familia, producto y cliente, y respuesta vacía con mensaje | Jeferson Marín | Must | 23 nov | - |
| S3-07 | [FE] Pantalla "Reportes" del panel: menú de reportes, filtros, tabla con formato de moneda y totales, mensaje cuando no hay datos y componente de gráficos (barras, líneas y pastel) | Agustín Soto | Must | 25 nov | S3-06 |
| S3-08 | [BE+FE] Exportar cada reporte a CSV y a Excel con los mismos datos de la pantalla | Agustín Soto | Must | 27 nov | S3-07 |

### E2 - HU-27 Integridad histórica de las ventas

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-09 | [BD] Migración 024: guardar en cada línea del pedido el nombre del producto, la familia, el costo unitario y el margen configurado al momento de la venta; llenar las líneas existentes con el costo del historial de inventario | Joaquín Rodríguez | Must | 21 nov | S3-02 |
| S3-10 | [BE] Guardar esos datos al confirmar un pedido, al registrar una venta manual y al editar las líneas de un pedido | Jeferson Marín | Must | 23 nov | S3-09 |
| S3-11 | [BD] Pruebas SQL de integridad: eliminar o desactivar un producto y cambiar el costo o el margen de una familia no cambia las ventas pasadas; una familia con ventas no se puede borrar | Joaquín Rodríguez | Must | 24 nov | S3-09 |

### E3 - HU-18 a HU-22 Reportes obligatorios

El detalle de cada reporte (columnas, filtros, gráfico, fuente y cómo se verifica) está en `reportes-sprint-3.md`.

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-12 | [BE] Reporte 1, ventas por cliente: monto total, cantidad de pedidos, ticket promedio y última compra, de mayor a menor y con Top N (HU-18) | Jeferson Marín | Must | 24 nov | S3-05, S3-06 |
| S3-13 | [BE] Reporte 2, ventas por familia: monto, unidades y porcentaje de participación en el período (HU-19) | Jeferson Marín | Must | 24 nov | S3-05, S3-06 |
| S3-14 | [BE] Reporte 3, margen por familia y por producto: venta, costo, utilidad y margen obtenido frente al margen configurado (HU-20) | Jeferson Marín | Must | 25 nov | S3-05, S3-10 |
| S3-15 | [BE] Reporte 4, ventas por período: por día, semana o mes, con la variación respecto al período anterior (HU-21) | Jeferson Marín | Must | 25 nov | S3-05, S3-06 |
| S3-16 | [BE] Reporte 5, matriz cliente x familia con totales por fila y por columna (HU-22) | Joaquín Rodríguez | Must | 25 nov | S3-05, S3-06 |
| S3-17 | [FE] Pantallas de los reportes 1, 2 y 3 con sus gráficos (barras del Top N, pastel de familias y barras de margen) | Agustín Soto | Must | 26 nov | S3-07, S3-12 a S3-14 |
| S3-18 | [FE] Pantallas de los reportes 4 y 5: gráfico de líneas por período y tabla cruzada | Juan Loaiza | Must | 26 nov | S3-07, S3-15, S3-16 |

### E4 - HU-23 a HU-26 Reportes electivos

El PDF pide al menos 3. Elegimos los reportes 7, 8 y 10 porque el modelo ya tiene casi todo lo que necesitan (historial de estados con fecha y bitácora desde el Sprint 2) y porque cubren requerimientos del SRS y del cliente. El reporte 6 queda como Could.

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-19 | [BD] Migración 025: existencia mínima por producto, que reemplaza el umbral fijo de 2 unidades en las alertas | Joaquín Rodríguez | Must | 22 nov | S3-02 |
| S3-20 | [BE+FE] Reporte 7, inventario valorizado (existencias x costo por producto y por familia) y productos por debajo de su existencia mínima (HU-23) | Joaquín Rodríguez | Must | 28 nov | S3-07, S3-19 |
| S3-21 | [BE+FE] Reporte 8, pedidos por estado: cantidad, monto y tiempo promedio entre estados (HU-24) | Juan Loaiza | Must | 28 nov | S3-07 |
| S3-22 | [BE+FE] Reporte 10, bitácora de modificaciones de pedidos: quién, cuándo y qué cambió (HU-25) | Agustín Soto | Must | 28 nov | S3-07 |
| S3-23 | [BE+FE] Reporte 6, productos más vendidos (Top 10 por unidades y por monto) y productos activos sin ventas en los últimos X días (HU-26) | Jeferson Marín | Could | 29 nov | S3-07 |

### E5 - HU-28 Logs de auditoría

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-24 | [BD] Migración 026: bitácora con identificador propio, correo opcional (para registrar intentos con correos que no existen) y categoría del evento | Joaquín Rodríguez | Must | 22 nov | S3-02 |
| S3-25 | [BE] Registrar en la bitácora el inicio y el cierre de sesión, los intentos fallidos y los bloqueos | Jeferson Marín | Must | 26 nov | S3-24 |
| S3-26 | [BE] Registrar los pagos (aprobado, rechazado, contra entrega y con crédito), las facturas emitidas y las funciones de administración que todavía no se registran | Jeferson Marín | Must | 27 nov | S3-24 |
| S3-27 | [FE] Consulta de la bitácora con filtros por categoría, usuario y rango de fechas | Agustín Soto | Must | 28 nov | S3-24 |

### E6 - Pendientes de los sprints anteriores

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-28 | [BE] Correo de recuperación con la cuenta del equipo: prueba con una bandeja real y capturas (HU-02, continúa SCRUM-157) | Jeferson Marín | Must | 21 nov | - |
| S3-29 | [BE+FE] Buscar en la tienda por código o SKU exacto (HU-06, RF-10) | Juan Loaiza | Should | 22 nov | - |
| S3-30 | [BE] Existencias iniciales de un producto nuevo como movimiento del historial de inventario (PB-33) | Agustín Soto | Should | 24 nov | - |
| S3-31 | [BD] Cargar la cédula jurídica, la dirección y las tarifas reales de envío del negocio (HU-12, PB-26, PB-27) | Joaquín Rodríguez | Must | 27 nov | S3-03 (datos del cliente) |
| S3-32 | [BE+FE] Formulario de contacto en la tienda que llega al correo del negocio (PB-04, RF-56) | Agustín Soto | Should | 27 nov | S3-03, S3-28 |
| S3-33 | [Docs] Verificar los pedidos activos sin límite: cinco pedidos seguidos del mismo cliente sin rechazo (PB-03, RF-29) | Agustín Soto | Should | 27 nov | - |

### E7 - HU-29 Historial y seguimiento de pedidos del cliente

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-34 | [BE] Filtros del historial del cliente (en tránsito, entregados, todos) y "Recibí mi pedido" para pasar a "entregado" un pedido en tránsito | Juan Loaiza | Should | 24 nov | - |
| S3-35 | [FE] "Mis pedidos" con filtros, línea de tiempo de los estados y botón "Recibí mi pedido" con confirmación | Juan Loaiza | Should | 27 nov | S3-34 |

### E8 - Cierre del Sprint 3: pruebas, documentación, manual y entrega final

| Clave | Tarea | Responsable | Prio. | Límite | Depende de |
|---|---|---|---|---|---|
| S3-36 | [BD] Diagrama ER final, DDL final (`schema.sql`) y scripts de las vistas y funciones de los reportes; `modelo-datos.md` con los cambios del Sprint 3 y su justificación | Joaquín Rodríguez | Must | 30 nov | S3-09, S3-19, S3-24 |
| S3-37 | [Docs] Guía para instalar y ejecutar el sistema desde el repositorio y los scripts (README y `database/guia.md`) | Jeferson Marín | Must | 30 nov | - |
| S3-38 | [Docs] Pruebas funcionales de cada reporte con capturas de los filtros, el resultado, el gráfico y la exportación | Agustín Soto | Must | 1 dic | - |
| S3-39 | [Docs] Verificación de totales contra consultas SQL directas (reportes 2 y 3) y prueba de integridad histórica, con ambas salidas | Joaquín Rodríguez | Must | 1 dic | S3-04 |
| S3-40 | [Docs] Prueba de seguridad (un cliente no entra a los reportes) y prueba de regresión del flujo completo de los sprints anteriores | Juan Loaiza | Must | 1 dic | - |
| S3-41 | [Docs] Manual breve de usuario del módulo de reportes: cómo acceder, filtrar, interpretar y exportar cada reporte | Agustín Soto | Must | 1 dic | - |
| S3-42 | [Docs] Demo interna (1 de diciembre) y guion de la demo final: el administrador gestiona productos y familias, un cliente compra y el administrador ve esa venta en los reportes | Juan Loaiza | Must | 1 dic | - |
| S3-43 | [Docs] Historias de usuario y criterios de aceptación de cada reporte con su estado | Juan Loaiza | Must | 2 dic | S3-38 |
| S3-44 | [Docs] Sprint Backlog, Product Backlog final y matriz de trazabilidad al cierre | Juan Loaiza | Must | 2 dic | - |
| S3-45 | [Docs] Retrospectiva final del proyecto | Juan Loaiza | Must | 2 dic | - |
| S3-46 | [Docs] Documento del Sprint 3: lo implementado, reportes elegidos y su justificación, estrategia de integridad histórica, cambios frente al Sprint 2, evidencias, backlogs, historias y retrospectiva | Juan Loaiza | Must | 2 dic | S3-36 a S3-45 |
| S3-47 | [Docs] Jira al día: cerrar las épicas del Sprint 2 y las del Sprint 3 cuando terminan sus historias | Juan Loaiza | Must | 4 dic | - |

## 4. Riesgos del sprint

| Riesgo | Qué hacemos |
|---|---|
| Los reportes muestran datos que no cuadran con la base | Todos los cálculos se hacen en la base de datos (vistas y funciones), sobre una sola vista de las líneas de venta (S3-05). Dos reportes se comparan contra SQL directo (S3-39) |
| Las ventas que ya existen no tienen el costo del momento de la venta | La migración 024 las llena con el costo del historial de inventario de ese momento. Se documenta como limitación para las líneas anteriores a la migración |
| Los reportes no muestran nada útil con pocos datos | Los datos de prueba (S3-04) cumplen el mínimo del PDF: 30 clientes, 200 pedidos y 3 meses |
| El cliente no entrega a tiempo los datos fiscales, las tarifas o el correo del negocio | Se piden el 19 de noviembre (S3-03). Si no llegan antes del congelamiento, HU-12 y PB-04 se entregan con los datos de prueba y se documentan como pendientes del cliente |
| Integrar todo al final, como nos pasó en el Sprint 2 | Los reportes obligatorios tienen que estar integrados el 26 de noviembre y el congelamiento es el 29 |
| Es el último sprint y nos cae con exámenes | Si nos atrasamos, salen primero las tareas Could (S3-23) y después las Should (E7, S3-29, S3-30, S3-32 y S3-33) |
