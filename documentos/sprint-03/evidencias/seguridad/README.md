# Prueba de seguridad del Sprint 3 (HU-28 y HU-30)

Prueba del 29/11 contra `develop` (hasta el PR #166), con la base reconstruida con `npm run db:reset` y las cuentas de la semilla. Se hizo contra el servidor levantado, con sesiones de verdad, no con roles simulados.

## Cómo repetirla

1. En `database`: `npm run db:reset`.
2. En `apps/server`: `npm run start` en una terminal y `npm run prueba:seguridad` en otra.

El script recorre todas las rutas que declaran los archivos `*.routes.js`, así que una ruta nueva entra sola. Termina con error si algún caso falla. Le suma un intento fallido a `cliente@correo.test`, así que no conviene correrlo más de 4 veces seguidas en 15 minutos.

## Resultado

| Caso | Qué se esperaba | Qué pasó | Evidencia |
|---|---|---|---|
| Un cliente con sesión pide el menú de reportes, cada reporte y la bitácora | 403 | 403 en las 4 rutas. El administrador recibe 200 en las mismas, así que el 403 es por el rol | `1-resultado-prueba-de-seguridad.txt`, parte 1 |
| El auditor usa todo lo del panel que no sea la bitácora o los reportes | 403 | 403 en las 45 rutas. 200 en la bitácora, los reportes y su sesión | `1-resultado-prueba-de-seguridad.txt`, parte 2 |
| Cada rechazo del auditor queda en la bitácora | 45 registros | 45 registros "Acceso denegado" con el correo del auditor, el método y la ruta | `2-bitacora-accesos-denegados-del-auditor.png` |
| Contraseña incorrecta de un usuario que existe | Queda en la bitácora sin la contraseña | El 29/11 **falló**: el servidor respondía 401 con el mensaje de siempre, pero no guardaba nada. Pasa desde el 2/12, con SCRUM-194 (ver abajo) | `1-resultado-prueba-de-seguridad.txt`, parte 3; `3-contrasena-incorrecta.png`; `5-bitacora-sin-el-intento-fallido.png` |
| Límite de intentos | Bloqueo al quinto intento | Al quinto sale "Demasiados intentos fallidos. Podrás volver a intentarlo en 10 minutos." y el botón queda desactivado | `4-limite-de-intentos.png` |

## Repetición del 2/12

Contra `develop` hasta el PR #196, con `npm run db:reset`. **79 de 79 casos bien** (`6-resultado-prueba-de-seguridad-2-12.txt`):

- **Parte 3:** el intento con `cliente@correo.test` y una contraseña mala responde 401 y deja un registro «Intento de inicio fallido» con el correo del cliente y el motivo «contraseña incorrecta». La contraseña no aparece en la bitácora.
- **Cambios al script:**
  - La bitácora se guarda sin esperarla, para que la respuesta tarde lo mismo exista o no la cuenta. Por eso el script ahora espera hasta un segundo antes de buscar el registro.
  - El auditor puede leer la lista de familias para filtrar los reportes (SCRUM-220), así que esa ruta pasó a la lista de las permitidas, igual que en `rutas-del-auditor.test.js`.

Las capturas de la bitácora con los intentos, el bloqueo, los cobros y los cambios del catálogo están en `../bitacora/`.

## Notas

- **El cliente que escribe una ruta del panel en el navegador** termina en la tienda, porque la ruta del panel lo manda a `/`. No hay captura porque la pantalla no muestra la dirección; lo que lo protege de verdad es el 403 del servidor de la parte 1.
- **Pantalla del auditor:** el 29/11 el auditor todavía no tenía panel, así que sus casos se probaron solo contra la API. El panel entró el 2/12 (PR #190, SCRUM-220); sus capturas están en `../auditor/`.
