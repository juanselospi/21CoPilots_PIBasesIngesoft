# Product Backlog actualizado sprint 3

**Fecha:** 19 de noviembre de 2026 · **Actualizado:** 3 de diciembre de 2026, con el estado final de cada elemento (sección 3)

**Cliente:** Daniel Cabezas

Partimos del Product Backlog al cierre del Sprint 2 (10 de noviembre) y lo actualizamos con el PDF del Sprint 3 ("Reportes de negocio y cierre del sistema"), las notas del profe del 13 de octubre que quedaron para este sprint y los pendientes que anotamos en `cambios-siguiente-sprint.md`.

## 1. Qué cambió

- **12 historias nuevas que salen del PDF del Sprint 3:** una por cada reporte (HU-18 a HU-22 obligatorios y HU-23 a HU-26 electivos), la integridad histórica de las ventas (HU-27) y los logs de auditoría (HU-28). El PDF pide historias y criterios de aceptación por reporte.
- **HU-15 se divide** en las historias de los reportes. Sus requerimientos del SRS quedan cubiertos así: RF-44 (ventas por producto y familia) con HU-19 y HU-20, RF-45 (inventario) con HU-23, RF-46 (pedidos por cliente) con HU-18, y RF-47 (rango de fechas) y RF-48 (exportar) en todos.
- **Historia nueva del profe:** HU-29 (historial y seguimiento de pedidos del cliente), que pidió el 13/10 para este sprint. Absorbe PB-06 (historial con filtros) y lo que quedaba de HU-14.
- **Elemento nuevo:** PB-33 (existencias iniciales como movimiento), que sale de los pendientes del Sprint 2 y deja el inventario valorizado consistente con su historial.
- **Se resuelve con un reporte:** PB-29 (umbral de alerta configurable) entra con el reporte 7 (HU-23), que agrega la existencia mínima por producto.
- **Siguen en el Sprint 3 desde el Sprint 2:** HU-02 y HU-12, que quedaron parciales, y HU-06, PB-03 y PB-04, que no entraron. El PDF pide atender los pendientes antes de agregar funcionalidades nuevas.
- **Requerimiento extra del 26/11:** llegaron dos pedidos nuevos para el proyecto:
  - un **tercer perfil de usuario, el auditor**, que entra como historia nueva (HU-30);
  - que **un intento de inicio de sesión con un usuario válido y la contraseña incorrecta quede auditado**. Ya estaba dentro de HU-28, pero ahora es un requisito explícito, así que HU-28 tiene un criterio propio para ese caso.
- **Retroalimentación de la demo del Sprint 2 (10/11):** dos observaciones que no habían entrado al backlog del 19/11:
  - **Mensajes ambiguos al editar un pedido pagado:** cuando el administrador agrega o quita productos, el sistema tiene que decir exactamente cuánto se pagó, cuánto crédito queda y cuánto falta por cobrar (HU-31);
  - **Confirmar los pagos con SINPE Móvil o en efectivo:** tiene que haber algo con qué comprobar que el pago se recibió (HU-32). Se relaciona con PB-11.
- **Pasan a trabajo futuro:** HU-13 (descuento por nivel de fidelidad) y lo que depende de ella (descuentos de PB-01, PB-13 y PB-25), la gestión de clientes en el panel (PB-20 a PB-22) y el carrito del administrador (PB-32). La justificación de cada una está en la sección 4.

## 2. Historias nuevas

### HU-18 - Reporte de ventas por cliente (reporte 1)

Como administrador, quiero ver cuánto me compró cada cliente, cuántos pedidos hizo, su ticket promedio y su última compra, para saber quiénes generan más ventas y con qué frecuencia compran.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 5 puntos - Sprint 3 - Cubre RF-46 y RF-47

| Criterio |
|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por cliente el monto total, la cantidad de pedidos, el ticket promedio y la fecha de su última compra, ordenados de mayor a menor monto, con el total general |
| Dado que indico un Top N<br>Cuando consulto el reporte<br>Entonces solo veo los N clientes que más compraron y un gráfico de barras con ellos |
| Dado que no hay ventas en el rango elegido<br>Cuando consulto el reporte<br>Entonces veo un mensaje que lo dice, no un error ni una tabla vacía |

### HU-19 - Reporte de ventas por familia de productos (reporte 2)

Como administrador, quiero ver cuánto vendió cada familia y qué porcentaje representa del total, para saber cómo se distribuyen mis ventas entre cartas, videojuegos, LEGO y las demás familias.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 3 puntos - Sprint 3 - Cubre RF-44 y RF-47

| Criterio |
|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por familia el monto vendido, las unidades y el porcentaje de participación, y los porcentajes suman 100 % |
| Dado el resultado del reporte<br>Cuando lo comparo con una consulta SQL directa sobre los pedidos del período<br>Entonces los montos y las unidades coinciden |
| Dado un producto que se cambió de familia después de venderse<br>Cuando consulto un período anterior al cambio<br>Entonces su venta sigue contando en la familia que tenía al venderse |

### HU-20 - Reporte de margen por familia y por producto (reporte 3)

Como administrador, quiero ver la venta, el costo, la utilidad y el margen real de cada familia y de cada producto, comparado con el margen que configuré, para saber si lo que gano es lo que esperaba.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 8 puntos - Sprint 3 - Cubre RF-44 - Depende de HU-27

| Criterio |
|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por familia la venta, el costo, la utilidad, el margen obtenido, el margen configurado y la diferencia, y puedo abrir cada familia para verlo por producto |
| Dado que cambié el margen de una familia después de tener ventas<br>Cuando consulto un período anterior al cambio<br>Entonces el margen configurado y el costo son los que había al momento de cada venta |
| Dado el resultado del reporte<br>Cuando lo comparo con una consulta SQL directa<br>Entonces la venta, el costo y la utilidad coinciden |

### HU-21 - Reporte de ventas por período (reporte 4)

Como administrador, quiero ver mis ventas agrupadas por día, semana o mes y cuánto cambiaron respecto al período anterior, para ver cómo evoluciona el negocio.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 5 puntos - Sprint 3 - Cubre RF-47

| Criterio |
|---|
| Dado que elijo un rango de fechas y una agrupación (día, semana o mes)<br>Cuando consulto el reporte<br>Entonces veo el monto vendido de cada período, su variación porcentual respecto al anterior y un gráfico de líneas |
| Dado el primer período del rango<br>Cuando no hay un período anterior con ventas<br>Entonces la variación aparece como "-" y no como error ni como infinito |

### HU-22 - Matriz cliente x familia (reporte 5)

Como administrador, quiero una tabla con mis clientes en las filas y las familias en las columnas con lo que compró cada uno, para saber qué le interesa a cada cliente.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 5 puntos - Sprint 3

| Criterio |
|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo una fila por cliente, una columna por familia y el monto en cada celda, con el total de cada fila y de cada columna |
| Dado el resultado del reporte<br>Cuando sumo una fila o una columna<br>Entonces coincide con el total de ese cliente en el reporte 1 o de esa familia en el reporte 2 |

### HU-23 - Inventario valorizado y alertas de reposición (reporte 7, electivo)

Como administrador, quiero ver cuánto vale mi inventario por producto y por familia y qué productos están por debajo de su existencia mínima, para decidir qué reponer.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 5 puntos - Sprint 3 - Cubre RF-45 y resuelve PB-29

| Criterio |
|---|
| Dado que consulto el reporte<br>Cuando se carga<br>Entonces veo por producto y por familia las existencias, el costo unitario y el valor (existencias x costo), con el total general |
| Dado que un producto tiene una existencia mínima de 5 y quedan 3 unidades<br>Cuando consulto las alertas de reposición<br>Entonces aparece en la lista con cuántas unidades le faltan |

### HU-24 - Pedidos por estado (reporte 8, electivo)

Como administrador, quiero ver cuántos pedidos y cuánto monto hay en cada estado y cuánto tardan en promedio entre estados, para saber si estoy despachando a tiempo.

- Épica: EP-06 Reportes - Prioridad: Alta (M), porque el PDF pide al menos 3 electivos - 5 puntos - Sprint 3

| Criterio |
|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo por estado la cantidad de pedidos y el monto, y el tiempo promedio de colocado a procesado, de procesado a en tránsito y de en tránsito a entregado |
| Dado un pedido de prueba con fechas conocidas en su historial<br>Cuando consulto el reporte<br>Entonces los tiempos coinciden con esas fechas |

### HU-25 - Bitácora de modificaciones de pedidos (reporte 10, electivo)

Como administrador, quiero ver qué pedidos se modificaron, quién lo hizo, cuándo y qué cambió, para controlar lo que hacen los empleados.

- Épica: EP-06 Reportes - Prioridad: Alta (M), porque el PDF pide al menos 3 electivos - 3 puntos - Sprint 3 - Relacionada con RF-52

| Criterio |
|---|
| Dado que un empleado cambió la cantidad de una línea de un pedido<br>Cuando consulto el reporte del período<br>Entonces veo el pedido, el empleado, la fecha, el valor anterior y el nuevo |
| Dado que filtro por un usuario<br>Cuando consulto el reporte<br>Entonces solo veo los cambios que hizo ese usuario |

### HU-26 - Productos más vendidos y sin movimiento (reporte 6, electivo)

Como administrador, quiero ver los 10 productos que más vendo y los que no se venden desde hace un tiempo, para decidir qué reponer y qué liquidar.

- Épica: EP-06 Reportes - Prioridad: Baja (C) - 3 puntos - Sprint 3

| Criterio |
|---|
| Dado que elijo un rango de fechas<br>Cuando consulto el reporte<br>Entonces veo el Top 10 por unidades y el Top 10 por monto |
| Dado que indico X días<br>Cuando consulto los productos sin movimiento<br>Entonces veo los productos activos que no tienen ventas en los últimos X días |

### HU-27 - Integridad histórica de las ventas

Como administrador, quiero que los reportes de períodos pasados no cambien aunque después modifique, desactive o elimine un producto o una familia, para poder confiar en los números de mi negocio.

- Épica: EP-06 Reportes - Prioridad: Alta (M) - 8 puntos - Sprint 3 - PDF del Sprint 3 sección c)

| Criterio |
|---|
| Dado que se confirma un pedido o se registra una venta manual<br>Cuando se guardan sus líneas<br>Entonces cada línea guarda el nombre del producto, su familia, el precio, el costo y el margen configurado de ese momento |
| Dado un reporte de un mes pasado<br>Cuando cambio el costo o el margen de una familia, o elimino o desactivo un producto, y vuelvo a consultar ese mes<br>Entonces el reporte da exactamente lo mismo |
| Dado que una familia o un producto tiene ventas<br>Cuando intento eliminarlo<br>Entonces no se borra físicamente: la familia no se puede eliminar y el producto queda "eliminado" con su historial |

### HU-28 - Logs de auditoría

Como propietario del negocio, quiero que las actividades importantes del sistema queden registradas, para saber quién hizo qué y cuándo si algo sale mal.

- Épica: EP-07 Administración y seguridad - Prioridad: Alta (M) - 5 puntos - Sprint 3 - Amplía RF-52 - PDF del Sprint 3 sección b) - Requerimiento extra del 26/11 (contraseña fallida de un usuario válido)

| Criterio |
|---|
| Dado que alguien inicia sesión, cierra sesión, falla la contraseña o queda bloqueado<br>Cuando consulto la bitácora<br>Entonces veo el evento con el correo usado y la fecha, aunque el correo no exista en el sistema |
| Dado que alguien intenta entrar con el correo de una cuenta que existe y una contraseña incorrecta<br>Cuando un administrador o el auditor consulta la bitácora<br>Entonces ve el evento «inicio de sesión fallido» con el correo de esa cuenta, la fecha y la hora y el motivo «contraseña incorrecta», separado de los intentos con correos que no tienen cuenta |
| Dado ese mismo intento fallido<br>Cuando el servidor le responde a quien intentó entrar<br>Entonces recibe el mismo mensaje «credenciales inválidas» de siempre y la respuesta tarda lo mismo exista o no la cuenta, y la contraseña que escribió no se guarda en ninguna parte, ni siquiera con hash |
| Dado que una cuenta llega a 5 intentos fallidos y queda bloqueada<br>Cuando consulto la bitácora<br>Entonces veo cada intento fallido y el bloqueo, y también los intentos que llegaron mientras estaba bloqueada |
| Dado que se procesa un pago (aprobado, rechazado, contra entrega o con crédito)<br>Cuando consulto la bitácora<br>Entonces veo el pago con su pedido, monto, resultado y fecha |
| Dado que un administrador crea, modifica o elimina productos, familias, inventario, pedidos o empleados<br>Cuando consulto la bitácora<br>Entonces veo quién lo hizo, cuándo y el valor anterior y nuevo, y puedo filtrar por categoría, usuario y fechas |

### HU-29 - Historial y seguimiento de pedidos del cliente

Como cliente, quiero ver el historial de mis pedidos filtrado por los que vienen en camino y los que ya recibí, seguir el estado de cada uno y avisar cuando me llegó, para no tener que preguntar por mensaje.

- Épica: EP-03 Carrito y pedidos - Prioridad: Media (S) - 5 puntos - Sprint 3 - Profe, 13/10, sección 1 y sección 2 - Absorbe PB-06 y lo que quedaba de HU-14

| Criterio |
|---|
| Dado que tengo pedidos en varios estados<br>Cuando filtro por "En tránsito" o "Entregados"<br>Entonces solo veo los pedidos que están en ese estado |
| Dado que abro uno de mis pedidos<br>Cuando lo consulto<br>Entonces veo cada estado por el que pasó con su fecha |
| Dado que mi pedido está en tránsito<br>Cuando confirmo "Recibí mi pedido"<br>Entonces el pedido pasa a "entregado", queda en su historial y ya no puedo volver a confirmarlo |

### HU-30 - Perfil de auditor

Como propietario del negocio, quiero darle a una persona una cuenta de auditor que pueda revisar lo que pasa en el sistema sin poder cambiar nada, para que alguien de afuera controle las operaciones sin riesgo de que modifique datos.

- Épica: EP-07 Administración y seguridad - Prioridad: Alta (M) - 5 puntos - Sprint 3 - Requerimiento extra del 26/11 - Relacionada con HU-28, RF-50 y RF-52

Es un **tercer perfil**, aparte del administrador (que incluye a los empleados) y del cliente. Los permisos exactos todavía no los definió el cliente; los criterios de abajo siguen la propuesta de [`matriz-permisos.md`](../diseño/matriz-permisos.md) § 5 y se ajustan cuando se confirme.

| Criterio |
|---|
| Dado que soy el propietario<br>Cuando creo una cuenta de auditor con nombre, correo y contraseña (con la misma política de contraseñas)<br>Entonces el auditor puede iniciar sesión, y la creación queda en la bitácora |
| Dado que soy auditor<br>Cuando entro al sistema<br>Entonces veo un panel de solo lectura con la bitácora y los reportes, con sus filtros y su exportación, y sin botones para crear, editar, eliminar ni cambiar estados |
| Dado que soy auditor<br>Cuando intento cualquier acción que cambia datos (por ejemplo editar un producto o cambiar el estado de un pedido), aunque escriba la ruta a mano<br>Entonces el servidor responde 403 y el intento queda en la bitácora como acceso denegado |
| Dado que soy auditor<br>Cuando intento usar el carrito, comprar, importar el Excel o administrar cuentas<br>Entonces el sistema no me lo permite |
| Dado que el propietario desactiva la cuenta del auditor<br>Cuando el auditor intenta entrar o usar una sesión abierta<br>Entonces ya no puede, y la cuenta no se borra para conservar lo que consultó |

### HU-31 - Montos claros al editar un pedido pagado

Como administrador, quiero ver cuánto se pagó, cuánto crédito se le da al cliente y cuánto falta por cobrar antes de agregar o quitar productos de un pedido ya pagado, para no equivocarme con el dinero del cliente.

- Épica: EP-03 Carrito y pedidos - Prioridad: Media (S) - 3 puntos - Sprint 3 - Retroalimentación de la demo del Sprint 2 (10/11) - Amplía HU-17 y PB-31

Hoy el diálogo para quitar un producto dice «lo cobrado queda como crédito a favor del cliente» sin decir cuánto, y desde la corrección del PR #135 ese crédito puede ser menor que el valor de la línea, o cero si el producto se agregó después y no se cobró. Al agregar un producto solo se avisa que «lo que se agregue no se cobra desde aquí», sin decir cuánto queda pendiente.

| Criterio |
|---|
| Dado un pedido pagado<br>Cuando abro el diálogo para quitar un producto, bajar su cantidad o reemplazarlo<br>Entonces antes de confirmar veo el monto pagado, el total actual, el total nuevo y el crédito exacto que va a quedar a favor del cliente, que puede ser $0.00 |
| Dado un pedido pagado<br>Cuando abro el diálogo para agregar un producto o subir su cantidad<br>Entonces antes de confirmar veo el monto pagado, el total nuevo y la diferencia que queda por cobrar |
| Dado que confirmo el cambio<br>Cuando se guarda<br>Entonces el aviso dice el crédito otorgado o el monto por cobrar con los mismos números del diálogo, y el detalle del pedido muestra en todo momento «pagado», «crédito otorgado» y «por cobrar» |
| Dado un pedido que no está pagado<br>Cuando lo edito<br>Entonces el diálogo solo muestra el total actual y el nuevo, sin hablar de crédito |

### HU-32 - Confirmar los pagos con SINPE Móvil, efectivo y contra entrega

Como administrador, quiero registrar el comprobante de un pago con SINPE Móvil y confirmar cuándo recibí el dinero en efectivo o contra entrega, para no despachar un pedido que todavía no se pagó.

- Épica: EP-05 (la misma de HU-12 y PB-31) - Prioridad: Media (S) - 5 puntos - Sprint 3 - Retroalimentación de la demo del Sprint 2 (10/11) - Relacionada con PB-11, HU-12, RF-41 y RF-69

Hoy el pago con SINPE Móvil en la tienda se aprueba solo, sin ningún comprobante. En las ventas manuales el efectivo, el datáfono y SINPE quedan aprobados apenas se registran. El pago contra entrega queda «pendiente», pero no hay forma de marcarlo como recibido, así que su factura nunca se emite.

| Criterio |
|---|
| Dado que pago con SINPE Móvil en la tienda<br>Cuando confirmo la compra<br>Entonces el sistema me pide el número de comprobante de la transferencia, el pedido queda con el pago «por confirmar» y lo veo así en «Mis pedidos» |
| Dado un pago con SINPE Móvil por confirmar<br>Cuando el administrador revisa el comprobante en el detalle del pedido y confirma que recibió el dinero<br>Entonces el pago pasa a aprobado, se emite la factura y queda en la bitácora quién lo confirmó y cuándo |
| Dado que el comprobante no coincide o el dinero no llegó<br>Cuando el administrador rechaza el pago con un motivo<br>Entonces el pago queda rechazado, el pedido no se despacha y el motivo queda en la bitácora |
| Dado un pedido contra entrega o una venta manual en efectivo<br>Cuando el administrador marca «Pago recibido» con el monto recibido<br>Entonces el pago pasa a aprobado, se emite la factura y queda en la bitácora |
| Dado el listado de pedidos del panel<br>Cuando filtro por pago «por confirmar»<br>Entonces veo solo los pedidos que todavía esperan la confirmación de su pago |

### PB-33 - Existencias iniciales como movimiento

Como administrador, quiero que las existencias con que creo un producto queden en el historial de inventario, para que el historial y el inventario valorizado expliquen todas las unidades del producto.

- Prioridad: Media (S) - 2 puntos - Sprint 3 - Pendiente 8 del documento del Sprint 2

| Criterio |
|---|
| Dado que creo un producto con 5 unidades<br>Cuando consulto su historial de movimientos<br>Entonces aparece un ingreso inicial de 5 unidades con su costo, la fecha y quién lo creó |

## 3. Product Backlog completo

Prioridad MoSCoW entre paréntesis. Est. = puntos de historia.

| ID | Historia / requerimiento | Prioridad | Est. | Sprint | Estado / nota |
|---|---|---|---|---|---|
| **Terminadas en el Sprint 1** | | | | | |
| HU-01 | Importación del catálogo desde Excel | Alta (M) | 8 | S1 | Terminada. |
| HU-04 | Cálculo automático del precio de venta | Alta (M) | 8 | S1 | Terminada. En S2 el margen y la importación se heredan de la familia (HU-16). |
| HU-05 | Consulta del catálogo con disponibilidad real | Alta (M) | 8 | S1 | Terminada. |
| PB-16 | Página de inicio con vitrina y productos por categoría | Media | - | S1 | Terminada. |
| PB-17 | Filtros del catálogo en el panel del administrador | Media | - | S1 | Terminada. |
| **Terminadas en el Sprint 2** | | | | | |
| HU-03 | Registro y clasificación de productos | Alta (M) | 5 | S1 -> S2 | Terminada. |
| HU-07 | Ingreso de mercancía en una sola pantalla | Alta (M) | 5 | S2 | Terminada. |
| HU-08 | Alerta de existencias bajas | Alta (M) | 5 | S2 | Terminada. En S3 el umbral pasa a ser por producto (HU-23). |
| HU-09 | Registro de ventas de otros canales | Alta (M) | - | S2 | Terminada, dentro de HU-17. |
| HU-10 | Carrito persistente con contrapedido | Alta (M) | 8 | S2 | Terminada. |
| HU-11 | Registro del cliente | Alta (M) | 5 | S2 | Terminada. |
| HU-16 | Familias de productos con importación y margen heredados | Alta (M) | 8 | S2 | Terminada. |
| HU-17 | Administración de pedidos | Alta (M) | 13 | S2 | Terminada. |
| PB-02 | Selección de modalidad de entrega | Alta (M) | 5 | S3 -> S2 | Terminada. |
| PB-05 | Bitácora de auditoría | Media (S) | 5 | S2 | Terminada. En S3 se amplía con HU-28. |
| PB-18 | Cuentas para empleados | Media (S) | 3 | S2 | Terminada. |
| PB-19 | Cerrar sesión y reglas de contraseña | Alta (M) | 3 | S2 | Terminada. |
| PB-23 | Buscar y filtrar pedidos en el panel | - | - | S2 | Terminada, dentro de HU-17. |
| PB-31 | Créditos a favor del cliente | Media (S) | 5 | S2 | Terminada, con el uso en el pago (total o parcial). |
| **Sprint 3: reportes, integridad y auditoría (estado al cierre, 3/12)** | | | | | |
| HU-15 | Reportes de ventas, inventario y pedidos por cliente | Alta (M) | 8 | S3 | Dividida en HU-18 a HU-26 (una historia por reporte). Sus puntos no se suman aparte. |
| HU-18 | Reporte 1: ventas por cliente | Alta (M) | 5 | S3 | **Nueva.** Terminada (PR #162 y #166). |
| HU-19 | Reporte 2: ventas por familia de productos | Alta (M) | 3 | S3 | **Nueva.** Terminada: servidor en el PR #175 (SCRUM-182) y pantalla con el pastel de participación (PR #184); capturas en `evidencias/reportes/2-ventas-por-familia/`. |
| HU-20 | Reporte 3: margen por familia y por producto | Alta (M) | 8 | S3 | **Nueva.** Terminada: servidor en el PR #176 (SCRUM-183), con el costo y el margen guardados en cada venta, y pantalla con las barras del margen (PR #184); capturas en `evidencias/reportes/3-margen-por-familia/`. |
| HU-21 | Reporte 4: ventas por período | Alta (M) | 5 | S3 | **Nueva.** Terminada: servidor en el PR #177 (SCRUM-184), por día, semana o mes y filtrable por canal; capturas en `evidencias/reportes/4-ventas-por-periodo/`. |
| HU-22 | Reporte 5: matriz cliente x familia | Alta (M) | 5 | S3 | **Nueva.** Terminada: la matriz funciona (PR #164 y #167) y su total coincide con el de los reportes 1, 2 y 4 (pruebas contra la base de los reportes). |
| HU-23 | Reporte 7: inventario valorizado y alertas de reposición | Alta (M) | 5 | S3 | **Nueva**, electiva. Terminada: PR #195 (SCRUM-189), con «Inventario valorizado» y «Productos bajo su existencia mínima» en el menú; capturas en `evidencias/reporte-7/`. |
| HU-24 | Reporte 8: pedidos por estado | Alta (M) | 5 | S3 | **Nueva**, electiva. Terminada (PR #168). |
| HU-25 | Reporte 10: bitácora de modificaciones de pedidos | Alta (M) | 3 | S3 | **Nueva**, electiva. Terminada: PR #185 (SCRUM-191); capturas en `evidencias/reportes/10-bitacora-de-pedidos/`. |
| HU-26 | Reporte 6: productos más vendidos y sin movimiento | Baja (C) | 3 | S3 | **Nueva**, electiva (Could). Terminada: PR #178 (SCRUM-192), con «Productos más vendidos» y «Productos sin ventas» en el menú; capturas en `evidencias/reportes/6-productos-mas-vendidos-y-sin-ventas/`. |
| HU-27 | Integridad histórica de las ventas | Alta (M) | 8 | S3 | **Nueva.** Terminada: disparadores de la migración 024 y pruebas SQL de integridad. |
| HU-28 | Logs de auditoría | Alta (M) | 5 | S3 | **Nueva.** Terminada: sesiones, intentos fallidos (incluida la contraseña incorrecta de un usuario válido) y bloqueos (PR #179), cobros, facturas y cambios del catálogo (PR #180) y filtros por categoría, usuario y fechas (PR #186); capturas en `evidencias/bitacora/`. |
| HU-30 | Perfil de auditor | Alta (M) | 5 | S3 | **Nueva** (requerimiento extra del 26/11). Parcial: base, servidor y panel del auditor listos, con 403 en todo lo que cambia datos; capturas en `evidencias/auditor/` (SCRUM-220, PR #190). Falta confirmar los permisos con el cliente (SCRUM-217). |
| HU-31 | Montos claros al editar un pedido pagado | Media (S) | 3 | S3 | **Nueva** (demo del Sprint 2, 10/11). Terminada: el servidor calcula los montos sin guardar (PR #157) y los diálogos los muestran antes de confirmar (PR #191, SCRUM-222); capturas en `evidencias/montos-edicion-pedido/`. Quedan en el backlog SCRUM-229 y SCRUM-230 (sección 4). |
| HU-32 | Confirmar los pagos con SINPE Móvil, efectivo y contra entrega | Media (S) | 5 | S3 | **Nueva** (demo del Sprint 2, 10/11). Terminada: base, servidor y cliente web (PR #159, #160 y #196, SCRUM-225); capturas en `evidencias/confirmacion-de-pagos/`. |
| HU-29 | Historial y seguimiento de pedidos del cliente | Media (S) | 5 | S3 | **Nueva.** Terminada (PR #155 y #156). Absorbe PB-06 (historial) y lo que quedaba de HU-14. |
| **Sprint 3: pendientes de los sprints anteriores** | | | | | |
| HU-02 | Inicio de sesión con permisos por rol (cont.) | Alta (M) | 5 | S1 -> S3 | **Terminada** (29/11). El correo de recuperación se probó con una bandeja real de Gmail; capturas en `evidencias/acceso/recuperacion-de-contrasena/`. |
| HU-12 | Confirmación del pedido, pago y facturación (cont.) | Alta (M) | 13 | S2 -> S3 | Parcial: la factura sigue con «POR DEFINIR» en la cédula jurídica y la dirección del negocio (SCRUM-172 y SCRUM-200). |
| HU-06 | Búsqueda y filtrado de productos (cliente) | Media (S) | 5 | S3 | Terminada: la búsqueda por código exacto entró el 29/11 (PR #154). |
| HU-14 | Seguimiento de pedidos | Alta (M) | 5 | S2 / S3 | Repartida: cambio de estado y cancelación en HU-17 (S2); seguimiento del cliente en HU-29 (S3). |
| PB-03 | Pedidos activos simultáneos sin límite | Alta (M) | 2 | S3 | **Terminada** (02/12). Cinco compras seguidas del mismo cliente sin rechazo, con prueba automática; capturas en `evidencias/pedidos/pedidos-activos-sin-limite/` (SCRUM-202). |
| PB-04 | Canal de contacto al correo del negocio | Alta (M) | 2 | S3 | **Terminada** (02/12). Formulario en `/contacto` que llega al correo del negocio (PR #188, SCRUM-201). Mientras el cliente no pase ese correo (SCRUM-172), los mensajes llegan al correo del equipo. |
| PB-26 | Configurar las tarifas de envío | - | - | S3 | Sigue con montos de prueba hasta que el cliente pase los reales (SCRUM-200). |
| PB-27 | Datos fiscales del negocio | - | - | S3 | Sigue en «POR DEFINIR» hasta que el cliente pase los datos (SCRUM-200). |
| PB-29 | Umbral de alerta de existencias configurable | - | - | S3 | Terminada con la migración 025: cada producto tiene su existencia mínima y las alertas la usan. |
| PB-33 | Existencias iniciales como movimiento | Media (S) | 2 | S3 | **Nueva.** **Terminada** (02/12). Las existencias con que se crea un producto quedan como un ingreso «Existencias iniciales» del historial (PR #187, SCRUM-199). |
| **Trabajo futuro (ver justificación en la sección 4)** | | | | | |
| HU-13 | Descuento por nivel de cliente frecuente | Alta (M) | 8 | - | Pasa a trabajo futuro. |
| PB-01 | Gestión de precios, descuentos y márgenes | Alta (M) | 5 | S2 / - | Márgenes terminados en S2 (HU-16); los descuentos pasan a trabajo futuro con HU-13. |
| PB-06 | Historial de compras y nivel en la cuenta del cliente | Media (S) | 3 | S3 / - | El historial pasa a HU-29; el nivel queda con HU-13. |
| PB-13 | Pago contra entrega para el nivel más alto | Baja (C) | 5 | - | Depende de HU-13. Hoy se ofrece contra entrega a todos los clientes. |
| PB-20 | Lista de clientes en el panel | - | - | - | Trabajo futuro. |
| PB-21 | Corregir los datos de un cliente | - | - | - | Trabajo futuro. |
| PB-22 | Últimos pedidos del cliente desde su ficha | - | - | - | Trabajo futuro. |
| PB-24 | Tablero de inicio del administrador | - | - | - | Trabajo futuro. |
| PB-25 | Editar la escala de niveles y los descuentos | - | - | - | Depende de HU-13. |
| PB-28 | Editar el texto de términos y condiciones | - | - | - | Trabajo futuro. El texto sigue provisional. |
| PB-32 | Carrito del administrador | Baja (C) | 3 | - | Trabajo futuro. |
| PB-07 | Reposición de producto defectuoso | Media (S) | 3 | - | Fuera del alcance inicial. |
| PB-08 | Retiro programado de productos de temporada | Media (S) | 3 | - | Fuera del alcance inicial. |
| PB-09 | Importación del archivo de clientes | Media (S) | 5 | - | Fuera del alcance inicial. |
| PB-10 | Número de guía de despacho | Media (S) | 3 | - | Fuera del alcance inicial. |
| PB-11 | Métodos de pago adicionales (SINPE, efectivo, datáfono) | Baja (C) | 5 | - | Emulados desde S2, sin integración real. La confirmación manual de SINPE, efectivo y contra entrega entra en S3 con HU-32. |
| PB-12 | Notificación por correo del cambio de estado | Baja (C) | 3 | - | Fuera del alcance inicial. |
| PB-14 | Respaldo automático de la base de datos | Muy baja (W) | 3 | - | Fuera del alcance inicial. |
| PB-15 | Cupones de descuento con vigencia y tope de usos | Muy baja (W) | 5 | - | En suspenso desde el SRS. |

## 4. Justificación de lo que pasa a trabajo futuro

El PDF del Sprint 3 centra el cierre en los reportes, la integridad histórica, la auditoría y en dejar el sistema estable. También pide terminar lo pendiente antes de meter cosas nuevas y que los reportes sean exactos antes que bonitos. Por eso sacamos esto:

| Elemento | Por qué no entra |
|---|---|
| HU-13, y con ella los descuentos de PB-01, PB-13 y PB-25 | Es la funcionalidad nueva más grande que quedaba (8 puntos más la configuración) y necesita datos que el cliente todavía no definió: el monto mínimo del descuento en dólares (el SRS lo da en colones). Además, aplicar descuentos ahora cambiaría los montos de las ventas justo cuando los reportes se tienen que verificar contra la base |
| PB-20, PB-21 y PB-22 (gestión de clientes en el panel) | No están en el PDF del Sprint 3. Los reportes 1 y 5 ya le muestran al administrador cuánto compra cada cliente y en qué familias, y el cliente puede corregir sus datos en "Mi cuenta" |
| PB-24 (tablero de inicio) | Los reportes cubren buena parte de lo que mostraría |
| PB-28 (texto de términos) | El texto definitivo lo tiene que dar el cliente |
| PB-32 (carrito del administrador) | Salió durante la implementación del Sprint 2 y aporta poco frente a lo que pide el PDF; un administrador puede comprar con una cuenta de cliente |
| SCRUM-229 y SCRUM-230 (mejoras de HU-31) | Salieron el 2/12 al probar HU-31, después del congelamiento. HU-31 cumple sus criterios: el panel muestra lo que falta cobrar, pero todavía no deja anotar que se cobró (SCRUM-229), y con algunos productos hay un centavo de diferencia entre lo que cobró el checkout y lo que calcula la edición (SCRUM-230) |
| PB-07 a PB-15 | Fuera del alcance inicial desde el SRS |
