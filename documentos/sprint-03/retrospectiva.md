# Retrospectiva final del proyecto

Sprint 3 (11 de noviembre - 4 de diciembre de 2026) y el proyecto completo · Equipo Twenty One CoPilots

Igual que en el Sprint 2, la armamos con las tres preguntas de siempre y la apoyamos en lo que quedó registrado en el repositorio y en Jira al cierre del sprint. La sección 4 recoge lo que dijo cada integrante en la reunión de cierre.

## 1. Sprint 3

### Qué funcionó

- La base hizo el trabajo pesado. La integridad histórica quedó en la base con disparadores (migración 024) y los reportes agrupan en la base sobre una sola vista (`reportes.v_lineas_venta`). Las pruebas SQL demuestran que cambiar o eliminar un producto o una familia no cambia las ventas pasadas.
- Los números cuadran. Los reportes 2 y 3 coinciden con una consulta SQL directa, el total de ventas es el mismo en los reportes 1, 2, 3, 4 y 5, y las respuestas de los reportes antes y después de la prueba de integridad histórica son idénticas byte por byte.
- Más pruebas. Pasamos de 466 a 617 en el servidor, de 114 a 197 en el cliente y de 210 a 305 en la base.
- Seguridad probada con sesiones de verdad. El auditor recibe 403 en las 45 rutas del panel que no son la bitácora ni los reportes, y cada intento queda en la bitácora. La prueba repetida el 2/12 pasó 79 de 79 casos y la regresión del flujo completo de los sprints anteriores no encontró fallos.
- El requerimiento extra no rompió nada. El perfil de auditor llegó el 26/11 y en tres días tenía su migración, su rol en el servidor y sus pruebas; su panel entró el 2/12.
- La retroalimentación se volvió historias. Las dos observaciones de la demo del Sprint 2 quedaron como HU-31 y HU-32, con criterios, y las dos se terminaron.

### Qué nos costó

- Integrar al final, otra vez. Entre el 11 y el 26/11 a `develop` solo entró un commit, de documentación. Los PR #154 a #166 se abrieron entre el 27 y el 29/11, y 13 se integraron el 29/11, el día del congelamiento. Después entraron 35 más: 16 el 30/11, 18 el 2/12 y uno la madrugada del 3/12. Las migraciones 024 a 027, que estaban para el 21 y 22/11, entraron el 29/11.
- La integración a mitad del sprint no pasó. El 26/11 tenían que estar los 5 reportes obligatorios de punta a punta. Al 29/11 había 2 en `develop` (1 y 5); los demás entraron entre el 30/11 y el 2/12, y la prueba funcional de todos los reportes se hizo el 2/12.
- Jira se veía más avanzado de lo que estaba. Al congelamiento, varias tareas estaban «en revisión» sin un PR ni una rama en el repositorio, como los reportes 2, 3, 4 y 6 y los eventos de sesión de la bitácora.
- Los datos del cliente. La cédula jurídica, la dirección y las tarifas reales se pidieron desde el Sprint 2 y todavía no llegan. La factura sigue con «POR DEFINIR».
- Jira tarde. El backlog se cargó el 27/11, 16 días después de empezar el sprint, y la retroalimentación de la demo del 10/11 entró al backlog ese mismo día.
- La carga quedó desigual al cierre. Al congelamiento había quien tenía casi todas sus tareas terminadas y quien tenía la mayoría por hacer; esas tareas entraron el 2/12, el día antes de la entrega.
- Cambios después del congelamiento. La dirección en cuatro partes (PR #201, con la migración 030) entró la madrugada del 3/12 y sin tarea en Jira. Era una mejora útil, pero cambió el modelo de datos el día de la entrega.

### Qué haríamos distinto

- Un PR chico cada pocos días. Nada se queda más de tres días en una rama sin abrir su PR. Si la pantalla no está lista, la ruta se integra igual y la pantalla después.
- «En revisión» solo con PR. Una tarea pasa a revisión en Jira cuando tiene su PR abierto, y el PR se enlaza en la tarea.
- Fecha límite para lo que depende del cliente. Si no llega, el mismo día se decide seguir con datos de prueba y se anota como pendiente del cliente.
- Jira el día de la planificación. El sprint se carga el mismo día y la retroalimentación de cada revisión se anota ese día.
- Revisar el tablero contra `develop`. Diez minutos dos veces por semana para ver qué está integrado de verdad y quién necesita ayuda.

## 2. Cómo nos fue con los compromisos del Sprint 2

| Compromiso | Qué pasó | ¿Se cumplió? |
|---|---|---|
| Decidir al planificar | Las decisiones del sprint quedaron en `cambios-siguiente-sprint.md` (SCRUM-171) y el modelo no cambió después de las migraciones 024 a 029, salvo la 030, que entró el 3/12. Pero esas migraciones se integraron el 29/11, no el 21 y 22/11 | Parcial |
| Pedir los datos antes | Estaba para el 19/11 (SCRUM-172) y sigue por hacer | No |
| Integrar por historia | Las historias se integraron juntas entre el 29/11 y el 2/12 | No |
| Respetar el congelamiento | El auditor y la retroalimentación de la demo entraron como excepción planeada, pero después del 29/11 también entraron reportes, la exportación, los filtros de la bitácora y la migración 030 | No |
| Cerrar las épicas | Las 11 épicas del Sprint 2 y las 10 del Sprint 3 siguen abiertas en Jira (SCRUM-216) | No |

## 3. El proyecto completo

| | Sprint 2 | Sprint 3 |
|---|---|---|
| Puntos completos | 70 de 88 | 84 de 102 |
| Tareas terminadas | 68 de 71 | 53 de 59 |
| Pruebas del servidor, cliente y base | 466, 114 y 210 | 617, 197 y 305 |
| Historias terminadas | 8 de 10 | 19 de 21 |

### Qué funcionó en todo el proyecto

- Una rama y un PR por tarea, con nombres y mensajes parecidos, así se puede seguir quién hizo qué desde el Sprint 1.
- Cada cambio al modelo con su migración y su justificación en `modelo-datos.md`. Cualquiera arma la base desde cero con `npm run db:reset`.
- La arquitectura por capas. Las reglas viven en el servidor y los permisos se revisan en el servidor, no solo en la pantalla, así un cliente o el auditor no pasan aunque escriban la ruta a mano.
- Las pruebas crecieron cada sprint y la regresión las usa para confirmar que nada se rompió.
- Anotar lo que no entra. `cambios-siguiente-sprint.md` y la sección de pendientes de cada documento dejaron claro qué pasaba al siguiente sprint.

### Qué nos costó en todo el proyecto

- Integrar al final en los Sprints 2 y 3, aunque lo pusimos como compromiso las dos veces.
- Los datos del cliente, que bloquearon la factura desde el Sprint 2.
- Estimar. En el Sprint 3 planeamos 102 puntos para tres semanas, pero el backlog estuvo listo el 19/11 y en Jira el 27/11, así que casi todo el código se escribió en la última semana. Se completaron 84, pero con la integración apretada al final.
- Jira y la documentación al cierre. Las épicas nunca se cerraron a tiempo y la documentación grande siempre entró en los últimos PR.

### Qué haríamos distinto en otro proyecto

- Integrar todos los días desde el primero, aunque sea poco.
- Planificar menos puntos y dejar una reserva para lo que pida el cliente a mitad del sprint.
- Una definición de terminado que incluya el PR integrado, sus pruebas y su evidencia, no solo el código escrito.
- Pedirle al cliente todo lo que falta en la primera reunión, con una fecha para cada dato.

## 4. Lo que dijo el equipo

Se llena en la reunión del 1/12, después de la demo interna.

| Integrante | Lo mejor del proyecto | Lo que cambiaría |
|---|---|---|
| Joaquín Rodríguez | | |
| Juan Loaiza | | |
| Agustín Soto | | |
| Jeferson Marín | | |
