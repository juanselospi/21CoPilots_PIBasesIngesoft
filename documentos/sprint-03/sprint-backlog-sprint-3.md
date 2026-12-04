# Sprint Backlog sprint 3

**Sprint:** 11 de noviembre - 4 de diciembre de 2026

**Fecha:** 19 de noviembre de 2026 · **Actualizado:** 3 de diciembre de 2026, con el estado final de cada tarea · **Cargado en Jira:** 27 de noviembre de 2026, sprint «SCRUM Sprint 3» (SCRUM-160 a SCRUM-228)

**Meta del sprint:** cerrar el proyecto. Que el administrador pueda analizar el negocio con los 5 reportes obligatorios y 4 electivos (con filtros, gráficos y exportación), que las ventas viejas no cambien aunque después se modifique o se borre un producto o una familia, que lo importante (inicios de sesión, pagos y cambios en el panel) quede en la bitácora y que todo el ciclo funcione junto sin romper nada de los sprints anteriores.

Lo manejamos igual que en los sprints anteriores: cada historia es una épica en Jira y la partimos en tareas por capa ([BD] base de datos, [BE] servidor, [FE] cliente web, [Docs] documentación). Cada tarea tiene responsable, fecha límite, prioridad y sus dependencias. Una rama por tarea y un PR a `develop`.

El alcance sale del PDF del Sprint 3 ("Reportes de negocio y cierre del sistema"). Como el PDF pide terminar lo pendiente antes de meter cosas nuevas, también entran las historias que quedaron a medias en el Sprint 2 y unos pendientes pequeños del backlog.

Las claves son las de Jira. Las épicas E1 a E10 son SCRUM-160 a SCRUM-169 (columna «Jira» del resumen) y las tareas son SCRUM-170 a SCRUM-228. Al cargarlo en Jira (27/11) agregamos tres tareas que se terminaron entre el 11 y el 19 de noviembre y no estaban en el backlog: SCRUM-226 (eliminar productos con historial, PR #151), SCRUM-227 (carrito del visitante, PR #149 y #150) y SCRUM-228 (validación de la tarjeta según su marca, PR #152 y #153). Esas tres y SCRUM-170, que es la entrega de la lección asincrónica, ya estaban terminadas cuando se cargó el sprint.

## Estado al cierre (3 de diciembre)

El 29/11 se congelaron las funcionalidades. Lo que estaba en revisión ese día entró a `develop` entre el 30/11 y el 2/12 (PR #167 a #200). Cada tarea de la sección 3 tiene su columna «Estado»:

- **Terminada:** está en `develop`, o es una tarea de documentación entregada.
- **En revisión**, **En curso** y **Por hacer:** lo que falta, con el motivo en la lista de abajo.

Los puntos completos son los de las historias terminadas según `historias-de-usuario.md`. Una épica puede tener tareas terminadas y no sumar puntos, porque sus historias tienen criterios parciales o pendientes.

| Épica | Historia | Pts | Pts completos | Tareas | Terminadas | Estado |
|---|---|---|---|---|---|---|
| E1 (SCRUM-160) | Fundaciones del Sprint 3 | - | - | 8 | 7 | Falta que el cliente pase sus datos (SCRUM-172) |
| E2 (SCRUM-161) | HU-27 Integridad histórica | 8 | 8 | 4 | 4 | Terminada |
| E3 (SCRUM-162) | HU-18 a HU-22 Reportes obligatorios | 26 | 26 | 7 | 7 | Terminada |
| E4 (SCRUM-163) | HU-23 a HU-26 Reportes electivos | 16 | 16 | 5 | 5 | Terminada |
| E5 (SCRUM-164) | HU-28 Logs de auditoría | 5 | 5 | 4 | 4 | Terminada |
| E6 (SCRUM-165) | HU-02, HU-12, HU-06, PB-03, PB-04 y PB-33 | 29 | 16 | 8 | 7 | Parcial: HU-12 espera los datos fiscales del cliente (SCRUM-200); lo demás está terminado |
| E7 (SCRUM-166) | HU-29 Historial del cliente | 5 | 5 | 2 | 2 | Terminada |
| E8 (SCRUM-167) | Cierre del Sprint 3 | - | - | 12 | 9 | En curso: faltan SCRUM-206, SCRUM-214 y SCRUM-216 |
| E9 (SCRUM-168) | HU-30 Perfil de auditor | 5 | 0 | 4 | 3 | Parcial: servidor y panel listos, falta la confirmación del cliente (SCRUM-217) |
| E10 (SCRUM-169) | HU-31 y HU-32 | 8 | 8 | 5 | 5 | Terminada |
| | **Total** | **102** | **84** | **59** | **53** | |

Por integrante: Juan 12 de 14, Joaquín 12 de 15, Jeferson 15 de 16 y Agustín 14 de 14. Lo que falta:

- SCRUM-172 y SCRUM-200: el cliente todavía no pasa la cédula jurídica, la dirección y las tarifas reales del negocio, ni el correo para el formulario de contacto. La factura sigue con «POR DEFINIR» y el envío con montos de prueba.
- SCRUM-217: el cliente todavía no confirma los permisos del auditor. Se implementó la propuesta de solo lectura.
- SCRUM-206: la guía de instalación está en `develop` (PR #182), pero falta que otro integrante la pruebe desde cero.
- SCRUM-214: la sección 4 de la retrospectiva, con lo que dijo cada integrante.
- SCRUM-216: cerrar las épicas en Jira al cerrar el sprint, el 4/12.

Después del congelamiento también entró el PR #201, que no tiene tarea en Jira: la dirección del cliente y del pedido en cuatro partes (provincia, cantón, distrito y dirección exacta, migración 030), los mensajes del sistema en «usted» y el nombre «Cuentas y bitácora» para la sección del panel que antes se llamaba «Configuración».

## 1. Resumen por historia

Puntos de historia en escala Fibonacci. Cada reporte es una historia, porque el PDF pide historias de usuario y criterios de aceptación por reporte. Las historias que quedaron parciales en el Sprint 2 (HU-02 y HU-12) vuelven a contar con su estimación original, igual que hicimos con HU-02 y HU-03 en el Sprint 2. Fundaciones y Cierre no llevan puntos.

| Épica | Jira | Historia | Pts | Tareas | Nota |
|---|---|---|---|---|---|
| E1 | SCRUM-160 | Fundaciones del Sprint 3: decisiones, datos de prueba y módulo base de reportes | - | 8 | Filtros, gráficos, exportación, casos vacíos y acceso solo de administrador |
| E2 | SCRUM-161 | HU-27 Integridad histórica de las ventas | 8 | 4 | Nueva; PDF sección c) |
| E3 | SCRUM-162 | HU-18 a HU-22 Reportes obligatorios | 26 | 7 | Nuevas; reportes 1 a 5 del PDF |
| E4 | SCRUM-163 | HU-23 a HU-26 Reportes electivos | 16 | 5 | Nuevas; reportes 7, 8, 10 y 6 del PDF |
| E5 | SCRUM-164 | HU-28 Logs de auditoría | 5 | 4 | Nueva; PDF sección b) |
| E6 | SCRUM-165 | HU-02, HU-12, HU-06, PB-03, PB-04 y PB-33 Pendientes de los sprints anteriores | 29 | 8 | HU-02 5 + HU-12 13 + HU-06 5 + PB-03 2 + PB-04 2 + PB-33 2 |
| E7 | SCRUM-166 | HU-29 Historial y seguimiento de pedidos del cliente | 5 | 2 | Nueva; profe, 13/10 |
| E8 | SCRUM-167 | Cierre del Sprint 3: pruebas, documentación, manual y entrega final | - | 12 | |
| E9 | SCRUM-168 | HU-30 Perfil de auditor | 5 | 4 | Nueva; requerimiento extra del 26/11 |
| E10 | SCRUM-169 | HU-31 y HU-32 Retroalimentación de la demo del Sprint 2 | 8 | 5 | Nuevas; HU-31 3 + HU-32 5 |
| | | **Total** | **102** | **59** | |

El requerimiento extra del 26/11 trae dos cosas. El **perfil de auditor** es la épica nueva E9. La **auditoría de la contraseña fallida de un usuario válido** ya estaba dentro de HU-28, así que no suma puntos: se precisó la tarea SCRUM-194 y se agregó su prueba a SCRUM-209.

La épica E10 junta dos observaciones de la demo del Sprint 2 (10/11) que no se habían pasado al backlog del 19/11: los montos ambiguos al editar un pedido pagado (HU-31) y la confirmación de los pagos con SINPE Móvil, efectivo y contra entrega (HU-32).

## 2. Prioridades y fechas clave

Must = lo pide el PDF del Sprint 3 o algo que lo pide depende de eso. Should = lo pidió el cliente o el profe, pero el sprint se puede aprobar sin eso. Could = si sobra tiempo.

Las fechas aplican lo que acordamos en la retrospectiva del Sprint 2: decidir el modelo al inicio, pedirle los datos al cliente desde el principio, integrar a mitad del sprint y respetar el congelamiento. La entrega sugerida es el jueves 3 de diciembre y el sprint cierra el viernes 4.

| Fecha | Qué tiene que estar |
|---|---|
| Jue 19 nov | Documentos de la lección asincrónica (SCRUM-170), reunión de decisiones (SCRUM-171) y solicitud de datos al cliente (SCRUM-172) |
| Dom 22 nov | Migraciones 024 (integridad histórica), 025 (existencia mínima) y 026 (bitácora) integradas en `develop` |
| Lun 23 nov | Datos de prueba con volumen, vista base de las ventas y módulo de reportes en el servidor |
| Jue 26 nov | Integración a mitad del sprint: los 5 reportes obligatorios funcionando de punta a punta en `develop`, con gráficos. Llega el requerimiento extra (auditor y contraseña fallida) |
| Vie 27 nov | Permisos del auditor confirmados con el cliente (SCRUM-217) |
| Sáb 28 nov | Reportes electivos, exportación y auditoría integrados |
| Dom 29 nov | Se congelan funcionalidades, solo correcciones |
| Lun 30 nov | Diagrama ER, DDL y guía de instalación finales |
| Mar 1 dic | Demo interna con todo el equipo y evidencias de pruebas |
| Mié 2 dic | Documento del Sprint 3, historias de usuario, backlogs, matriz y retrospectiva final |
| Jue 3 dic | Entrega final y demo en vivo |
| Vie 4 dic | Cierre del sprint en Jira |

| Integrante | Tareas asignadas |
|---|---|
| Juan Loaiza | 14 |
| Joaquín Rodríguez | 15 |
| Jeferson Marín | 16 (2 ya terminadas) |
| Agustín Soto | 14 (1 ya terminada) |

En el Sprint 2 Jeferson tuvo 28 tareas, casi el doble que los demás. En este sprint repartimos mejor el servidor: Joaquín hace la matriz cliente x familia y el inventario valorizado, Juan el historial del cliente y los pedidos por estado, y Agustín la exportación, la bitácora de pedidos, el formulario de contacto y las existencias iniciales, de punta a punta.

## 3. Tareas del sprint

Las tareas van ordenadas por fecha límite dentro de cada épica. "Depende de" indica qué tarea tiene que estar terminada antes (en Jira, "is blocked by").

### E1 (SCRUM-160) - Fundaciones del Sprint 3: decisiones, datos de prueba y módulo base de reportes

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-170 | [Docs] Lección asincrónica del 17/11: Sprint Backlog, Product Backlog, matriz de trazabilidad, roles y reportes | Juan Loaiza | Must | 19 nov | - | Terminada |
| SCRUM-171 | [Docs] Reunión de decisiones del Sprint 3 y registro en `cambios-siguiente-sprint.md`: estrategia de integridad histórica, reportes electivos, eventos de auditoría y existencia mínima por producto | Joaquín Rodríguez | Must | 19 nov | - | Terminada |
| SCRUM-172 | [Docs] Pedir al cliente los datos pendientes: cédula jurídica y dirección del negocio, tarifas reales de envío y correo del negocio | Joaquín Rodríguez | Must | 19 nov | - | Por hacer |
| SCRUM-173 | [BD] Datos de prueba con volumen: al menos 30 clientes y 200 pedidos repartidos en 3 meses (septiembre a noviembre), productos de todas las familias, un producto eliminado y otro desactivado, y una familia con costo o margen cambiado después de tener ventas | Joaquín Rodríguez | Must | 23 nov | SCRUM-178 | Terminada |
| SCRUM-174 | [BD] Vista base de las líneas de venta (datos al momento de la venta, estado vigente, sin pedidos cancelados) e índices por fecha para los reportes | Joaquín Rodríguez | Must | 23 nov | SCRUM-178 | Terminada |
| SCRUM-175 | [BE] Módulo de reportes en el servidor: rutas solo para administradores, rango de fechas obligatorio, filtros por familia, producto y cliente, y respuesta vacía con mensaje | Jeferson Marín | Must | 23 nov | - | Terminada |
| SCRUM-176 | [FE] Pantalla "Reportes" del panel: menú de reportes, filtros, tabla con formato de moneda y totales, mensaje cuando no hay datos y componente de gráficos (barras, líneas y pastel) | Agustín Soto | Must | 25 nov | SCRUM-175 | Terminada |
| SCRUM-177 | [BE+FE] Exportar cada reporte a CSV y a Excel con los mismos datos de la pantalla | Agustín Soto | Must | 27 nov | SCRUM-176 | Terminada (PR #183) |

### E2 (SCRUM-161) - HU-27 Integridad histórica de las ventas

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-178 | [BD] Migración 024: guardar en cada línea del pedido el nombre del producto, la familia, el costo unitario y el margen configurado al momento de la venta; llenar las líneas existentes con el costo del historial de inventario | Joaquín Rodríguez | Must | 21 nov | SCRUM-171 | Terminada |
| SCRUM-179 | [BE] Guardar esos datos al confirmar un pedido, al registrar una venta manual y al editar las líneas de un pedido | Jeferson Marín | Must | 23 nov | SCRUM-178 | Terminada (PR #181) |
| SCRUM-180 | [BD] Pruebas SQL de integridad: eliminar o desactivar un producto y cambiar el costo o el margen de una familia no cambia las ventas pasadas; una familia con ventas no se puede borrar | Joaquín Rodríguez | Must | 24 nov | SCRUM-178 | Terminada |
| SCRUM-226 | [BE+FE] Eliminar productos con historial como baja lógica en el servidor y el panel (C-28, PR #151). **Terminada** el 11/11 | Agustín Soto | Must | 11 nov | - | Terminada |

### E3 (SCRUM-162) - HU-18 a HU-22 Reportes obligatorios

El detalle de cada reporte (columnas, filtros, gráfico, fuente y cómo se verifica) está en `reportes-sprint-3.md`.

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-181 | [BE] Reporte 1, ventas por cliente: monto total, cantidad de pedidos, ticket promedio y última compra, de mayor a menor y con Top N (HU-18) | Jeferson Marín | Must | 24 nov | SCRUM-174, SCRUM-175 | Terminada |
| SCRUM-182 | [BE] Reporte 2, ventas por familia: monto, unidades y porcentaje de participación en el período (HU-19) | Jeferson Marín | Must | 24 nov | SCRUM-174, SCRUM-175 | Terminada (PR #175) |
| SCRUM-183 | [BE] Reporte 3, margen por familia y por producto: venta, costo, utilidad y margen obtenido frente al margen configurado (HU-20) | Jeferson Marín | Must | 25 nov | SCRUM-174, SCRUM-179 | Terminada (PR #176) |
| SCRUM-184 | [BE] Reporte 4, ventas por período: por día, semana o mes, con la variación respecto al período anterior (HU-21) | Jeferson Marín | Must | 25 nov | SCRUM-174, SCRUM-175 | Terminada (PR #177) |
| SCRUM-185 | [BE] Reporte 5, matriz cliente x familia con totales por fila y por columna (HU-22) | Joaquín Rodríguez | Must | 25 nov | SCRUM-174, SCRUM-175 | Terminada |
| SCRUM-186 | [FE] Pantallas de los reportes 1, 2 y 3 con sus gráficos (barras del Top N, pastel de familias y barras de margen) | Agustín Soto | Must | 26 nov | SCRUM-176, SCRUM-181 a SCRUM-183 | Terminada (PR #184) |
| SCRUM-187 | [FE] Pantallas de los reportes 4 y 5: gráfico de líneas por período y tabla cruzada | Juan Loaiza | Must | 26 nov | SCRUM-176, SCRUM-184, SCRUM-185 | Terminada (PR #167) |

### E4 (SCRUM-163) - HU-23 a HU-26 Reportes electivos

El PDF pide al menos 3. Elegimos los reportes 7, 8 y 10 porque el modelo ya tiene casi todo lo que necesitan (historial de estados con fecha y bitácora desde el Sprint 2) y porque cubren requerimientos del SRS y del cliente. El reporte 6 queda como Could.

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-188 | [BD] Migración 025: existencia mínima por producto, que reemplaza el umbral fijo de 2 unidades en las alertas | Joaquín Rodríguez | Must | 22 nov | SCRUM-171 | Terminada |
| SCRUM-189 | [BE+FE] Reporte 7, inventario valorizado (existencias x costo por producto y por familia) y productos por debajo de su existencia mínima (HU-23) | Joaquín Rodríguez | Must | 28 nov | SCRUM-176, SCRUM-188 | Terminada (PR #195) |
| SCRUM-190 | [BE+FE] Reporte 8, pedidos por estado: cantidad, monto y tiempo promedio entre estados (HU-24) | Juan Loaiza | Must | 28 nov | SCRUM-176 | Terminada (PR #168) |
| SCRUM-191 | [BE+FE] Reporte 10, bitácora de modificaciones de pedidos: quién, cuándo y qué cambió (HU-25) | Agustín Soto | Must | 28 nov | SCRUM-176 | Terminada (PR #185) |
| SCRUM-192 | [BE+FE] Reporte 6, productos más vendidos (Top 10 por unidades y por monto) y productos activos sin ventas en los últimos X días (HU-26) | Jeferson Marín | Could | 29 nov | SCRUM-176 | Terminada (PR #178) |

### E5 (SCRUM-164) - HU-28 Logs de auditoría

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-193 | [BD] Migración 026: bitácora con identificador propio, correo opcional (para registrar intentos con correos que no existen) y categoría del evento | Joaquín Rodríguez | Must | 22 nov | SCRUM-171 | Terminada |
| SCRUM-194 | [BE] Registrar en la bitácora el inicio y el cierre de sesión, los intentos fallidos y los bloqueos. Desde el 26/11 es requisito explícito que **el intento con un usuario válido y la contraseña incorrecta quede auditado**, con el motivo «contraseña incorrecta» y separado de los correos sin cuenta. El registro no espera a la base antes de responder, para que la respuesta tarde lo mismo exista o no la cuenta, y nunca guarda la contraseña escrita | Jeferson Marín | Must | 26 nov | SCRUM-193 | Terminada (PR #179) |
| SCRUM-195 | [BE] Registrar los pagos (aprobado, rechazado, contra entrega y con crédito), las facturas emitidas y las funciones de administración que todavía no se registran | Jeferson Marín | Must | 27 nov | SCRUM-193 | Terminada (PR #180) |
| SCRUM-196 | [FE] Consulta de la bitácora con filtros por categoría, usuario y rango de fechas | Agustín Soto | Must | 28 nov | SCRUM-193 | Terminada (PR #186) |

### E6 (SCRUM-165) - Pendientes de los sprints anteriores

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-197 | [BE] Correo de recuperación con la cuenta del equipo: prueba con una bandeja real y capturas (HU-02, continúa SCRUM-157) | Jeferson Marín | Must | 21 nov | - | Terminada |
| SCRUM-198 | [BE+FE] Buscar en la tienda por código o SKU exacto (HU-06, RF-10) | Juan Loaiza | Should | 22 nov | - | Terminada |
| SCRUM-199 | [BE] Existencias iniciales de un producto nuevo como movimiento del historial de inventario (PB-33) | Agustín Soto | Should | 24 nov | - | Terminada (PR #187) |
| SCRUM-200 | [BD] Cargar la cédula jurídica, la dirección y las tarifas reales de envío del negocio (HU-12, PB-26, PB-27) | Joaquín Rodríguez | Must | 27 nov | SCRUM-172 (datos del cliente) | Por hacer |
| SCRUM-201 | [BE+FE] Formulario de contacto en la tienda que llega al correo del negocio (PB-04, RF-56) | Agustín Soto | Should | 27 nov | SCRUM-172, SCRUM-197 | Terminada (PR #188) |
| SCRUM-202 | [Docs] Verificar los pedidos activos sin límite: cinco pedidos seguidos del mismo cliente sin rechazo (PB-03, RF-29) | Agustín Soto | Should | 27 nov | - | Terminada (PR #189) |
| SCRUM-227 | [FE] Carrito del visitante: aviso de que necesita iniciar sesión y agregar al entrar lo que eligió antes (HU-10, PR #149 y #150). **Terminada** el 11/11 | Jeferson Marín | Should | 11 nov | - | Terminada |
| SCRUM-228 | [FE] Validar la tarjeta según su marca en el checkout y mostrar el número en grupos de 4 (HU-12, PR #152 y #153). **Terminada** el 11/11 | Jeferson Marín | Should | 11 nov | - | Terminada |

### E7 (SCRUM-166) - HU-29 Historial y seguimiento de pedidos del cliente

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-203 | [BE] Filtros del historial del cliente (en tránsito, entregados, todos) y "Recibí mi pedido" para pasar a "entregado" un pedido en tránsito | Juan Loaiza | Should | 24 nov | - | Terminada |
| SCRUM-204 | [FE] "Mis pedidos" con filtros, línea de tiempo de los estados y botón "Recibí mi pedido" con confirmación | Juan Loaiza | Should | 27 nov | SCRUM-203 | Terminada |

### E8 (SCRUM-167) - Cierre del Sprint 3: pruebas, documentación, manual y entrega final

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-205 | [BD] Diagrama ER final, DDL final (`schema.sql`) y scripts de las vistas y funciones de los reportes; `modelo-datos.md` con los cambios del Sprint 3 y su justificación | Joaquín Rodríguez | Must | 30 nov | SCRUM-178, SCRUM-188, SCRUM-193 | Terminada (PR #200) |
| SCRUM-206 | [Docs] Guía para instalar y ejecutar el sistema desde el repositorio y los scripts (README y `database/guia.md`) | Jeferson Marín | Must | 30 nov | - | En revisión (PR #182, falta que otro integrante pruebe la guía) |
| SCRUM-207 | [Docs] Pruebas funcionales de cada reporte con capturas de los filtros, el resultado, el gráfico y la exportación | Agustín Soto | Must | 1 dic | - | Terminada (PR #193) |
| SCRUM-208 | [Docs] Verificación de totales contra consultas SQL directas (reportes 2 y 3) y prueba de integridad histórica, con ambas salidas | Joaquín Rodríguez | Must | 1 dic | SCRUM-173 | Terminada (PR #195) |
| SCRUM-209 | [Docs] Prueba de seguridad (un cliente no entra a los reportes; el auditor recibe 403 en todo lo que cambia datos; una contraseña fallida de un usuario válido aparece en la bitácora) y prueba de regresión del flujo completo de los sprints anteriores | Juan Loaiza | Must | 1 dic | SCRUM-194, SCRUM-219 | Terminada (PR #170) |
| SCRUM-210 | [Docs] Manual breve de usuario del módulo de reportes: cómo acceder, filtrar, interpretar y exportar cada reporte | Agustín Soto | Must | 1 dic | - | Terminada (PR #194) |
| SCRUM-211 | [Docs] Demo interna (1 de diciembre) y guion de la demo final: el administrador gestiona productos y familias, un cliente compra y el administrador ve esa venta en los reportes | Juan Loaiza | Must | 1 dic | - | Terminada (PR #169) |
| SCRUM-212 | [Docs] Historias de usuario y criterios de aceptación de cada reporte con su estado | Juan Loaiza | Must | 2 dic | SCRUM-207 | Terminada (PR #171) |
| SCRUM-213 | [Docs] Sprint Backlog, Product Backlog final y matriz de trazabilidad al cierre | Juan Loaiza | Must | 2 dic | - | Terminada |
| SCRUM-214 | [Docs] Retrospectiva final del proyecto | Juan Loaiza | Must | 2 dic | - | En curso: falta la sección 4 |
| SCRUM-215 | [Docs] Documento del Sprint 3: lo implementado, reportes elegidos y su justificación, estrategia de integridad histórica, cambios frente al Sprint 2, evidencias, backlogs, historias y retrospectiva | Juan Loaiza | Must | 2 dic | SCRUM-205 a SCRUM-214 | Terminada |
| SCRUM-216 | [Docs] Jira al día: cerrar las épicas del Sprint 2 y las del Sprint 3 cuando terminan sus historias | Juan Loaiza | Must | 4 dic | - | Por hacer |

### E9 (SCRUM-168) - HU-30 Perfil de auditor

Requerimiento extra del 26/11. El auditor es un tercer perfil de solo lectura: revisa la bitácora y los reportes y no cambia nada. Los permisos de estas tareas siguen la propuesta de [`matriz-permisos.md`](../diseño/matriz-permisos.md) § 5 hasta que el cliente los confirme (SCRUM-217).

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-217 | [Docs] Confirmar con el cliente qué puede ver el auditor y quién crea su cuenta; actualizar `matriz-permisos.md` con la columna del auditor y anotar la decisión en `cambios-siguiente-sprint.md` | Joaquín Rodríguez | Must | 27 nov | - | Por hacer |
| SCRUM-218 | [BD] Migración 027: especialización `admin.auditor` (correo, activo, quién la creó), con prueba SQL de que una cuenta de auditor no puede registrar movimientos de inventario ni tener carrito | Joaquín Rodríguez | Must | 28 nov | SCRUM-193, SCRUM-217 | Terminada |
| SCRUM-219 | [BE] Rol `auditor` en la sesión y en `exigirRol`; la bitácora y los reportes aceptan administrador o auditor, y todo lo que cambia datos sigue siendo solo del administrador; el propietario crea, lista y desactiva cuentas de auditor; pruebas de 401 y 403 por ruta | Jeferson Marín | Must | 29 nov | SCRUM-218 | Terminada |
| SCRUM-220 | [FE] Panel del auditor de solo lectura (bitácora y reportes, sin botones de acciones) y su ruta protegida; en Configuración, el propietario crea la cuenta del auditor | Agustín Soto | Must | 30 nov | SCRUM-219, SCRUM-196 | Terminada (PR #190) |

### E10 (SCRUM-169) - HU-31 y HU-32 Retroalimentación de la demo del Sprint 2

Observaciones del 10/11 sobre lo que ya estaba hecho. No cambian el modelo de pedidos ni el de créditos: cambian lo que se le muestra al administrador y agregan el paso de confirmar un pago.

| Clave | Tarea | Responsable | Prio. | Límite | Depende de | Estado |
|---|---|---|---|---|---|---|
| SCRUM-221 | [BE] Vista previa de un cambio a un pedido sin guardarlo: total actual y nuevo, monto pagado, crédito que se daría y diferencia por cobrar, con la misma regla de créditos que ya se aplica al guardar (PR #135); la respuesta del cambio guardado trae los mismos montos (HU-31) | Juan Loaiza | Should | 29 nov | - | Terminada |
| SCRUM-222 | [FE] Los diálogos de agregar, quitar, cambiar la cantidad y reemplazar muestran esos montos antes de confirmar; el aviso de éxito y el detalle del pedido muestran «pagado», «crédito otorgado» y «por cobrar» (HU-31) | Agustín Soto | Should | 30 nov | SCRUM-221 | Terminada (PR #191) |
| SCRUM-223 | [BD] Migración 028: en `pagos.pago`, el número de comprobante, quién confirmó o rechazó el pago, cuándo y el motivo del rechazo; con prueba SQL de que un pago aprobado no vuelve a pendiente (HU-32) | Jeferson Marín | Should | 28 nov | - | Terminada |
| SCRUM-224 | [BE] SINPE Móvil en la tienda queda «pendiente» con su comprobante hasta que un administrador lo confirma o lo rechaza; «Pago recibido» para contra entrega y efectivo; la factura se emite al confirmar; todo queda en la bitácora; filtro de pago por confirmar en el listado del panel (HU-32) | Jeferson Marín | Should | 29 nov | SCRUM-223 | Terminada |
| SCRUM-225 | [FE] El checkout pide el número de comprobante de SINPE y muestra «pago por confirmar»; «Mis pedidos» muestra el estado del pago; en el detalle del pedido del panel, botones «Confirmar pago», «Rechazar pago» y «Pago recibido» con confirmación (HU-32) | Agustín Soto | Should | 30 nov | SCRUM-224 | Terminada (PR #196) |

El 2/12, al probar HU-31, salieron dos mejoras que quedaron en el backlog de Jira, fuera de este sprint: SCRUM-229 (registrar el cobro de la diferencia de un pedido ya pagado, porque hoy el panel muestra lo que falta cobrar pero no deja anotar que se cobró) y SCRUM-230 (guardar en la línea el precio con impuesto que se cobró, para quitar la diferencia de un centavo entre el checkout y la edición). HU-31 cumple sus criterios sin ellas.

## 4. Riesgos del sprint

| Riesgo | Qué hacemos |
|---|---|
| Los reportes muestran datos que no cuadran con la base | Todos los cálculos se hacen en la base de datos (vistas y funciones), sobre una sola vista de las líneas de venta (SCRUM-174). Dos reportes se comparan contra SQL directo (SCRUM-208) |
| Las ventas que ya existen no tienen el costo del momento de la venta | La migración 024 las llena con el costo del historial de inventario de ese momento. Se documenta como limitación para las líneas anteriores a la migración |
| Los reportes no muestran nada útil con pocos datos | Los datos de prueba (SCRUM-173) cumplen el mínimo del PDF: 30 clientes, 200 pedidos y 3 meses |
| El cliente no entrega a tiempo los datos fiscales, las tarifas o el correo del negocio | Se piden el 19 de noviembre (SCRUM-172). Si no llegan antes del congelamiento, HU-12 y PB-04 se entregan con los datos de prueba y se documentan como pendientes del cliente |
| Integrar todo al final, como nos pasó en el Sprint 2 | Los reportes obligatorios tienen que estar integrados el 26 de noviembre y el congelamiento es el 29 |
| El requerimiento del auditor llegó el 26/11, tres días antes del congelamiento, y sus permisos no están definidos | Se acepta como excepción al congelamiento solo para E9 (la tarea del panel cierra el 30/11). Mientras el cliente no confirme, se implementa la propuesta de solo lectura, que es la más segura y la más fácil de ampliar después. La auditoría de la contraseña fallida va primero, porque ya estaba planificada en SCRUM-194 |
| La retroalimentación de la demo del Sprint 2 (10/11) no se pasó al backlog del 19/11 y se agregó el 27/11 | Entra como E10, con prioridad Should, y con la misma excepción al congelamiento que E9 (las tareas del cliente web cierran el 30/11). HU-31 va primero porque es más pequeña y solo cambia lo que se muestra. De aquí en adelante, la retroalimentación de cada revisión se anota el mismo día en `cambios-siguiente-sprint.md` |
| Es el último sprint y nos cae con exámenes | Si nos atrasamos, salen primero las tareas Could (SCRUM-192) y después las Should (E7, E10, SCRUM-198, SCRUM-199, SCRUM-201 y SCRUM-202) |
