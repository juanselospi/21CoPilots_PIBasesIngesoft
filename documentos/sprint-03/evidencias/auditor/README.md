# Panel del auditor (HU-30, SCRUM-220)

Prueba del 02/12 en la base local con las cuentas de la semilla. El propietario (`admin@dchobbies.test`) crea y desactiva cuentas de auditor en Configuración → Auditores, y el auditor entra a su propio panel, que solo tiene la bitácora y los reportes.

| Paso | Captura | Qué muestra |
|---|---|---|
| 1 | `1-configuracion-auditores.png` | La pestaña «Auditores» de Configuración, solo para el propietario, con las cuentas que ya existían. |
| 2 | `2-crear-auditor.png` | El formulario «Agregar auditor»: los mismos datos y la misma política de contraseñas que para un empleado. |
| 3 | `3-auditor-creado.png` | El aviso de la cuenta creada y la cuenta nueva en la tabla, activa y creada por el propietario. |
| 4 | `4-desactivar-auditor.png` | El diálogo para desactivar otra cuenta de auditor: se cierran sus sesiones y la cuenta no se borra. |
| 5 | `5-auditor-desactivado.png` | La cuenta desactivada queda «Inactivo», con el botón «Reactivar». |
| 6 | `6-auditor-desactivado-no-entra.png` | La cuenta desactivada ya no puede iniciar sesión. |
| 7 | `7-panel-del-auditor-bitacora.png` | Al iniciar sesión, el auditor nuevo llega a `/auditoria/bitacora`. La barra solo tiene «Bitácora» y «Reportes», con el aviso «Solo lectura» y sin alertas de inventario. La bitácora tiene los mismos filtros que la del administrador. |
| 8 | `8-panel-del-auditor-reporte.png` | El reporte de ventas por familia en el panel del auditor, con sus filtros (incluida la lista de familias), el gráfico, la tabla y los botones de exportar. |
| 9 | `9-panel-del-auditor-exportar.png`, `9-margen-por-familia.xlsx` | El auditor exporta el reporte de margen a Excel; el archivo descargado va al lado. |
| 10 | `10-menu-de-la-cuenta.png` | La bitácora registra la creación, la desactivación y el intento de entrar con la cuenta desactivada. El menú de la cuenta del auditor solo tiene «Mi cuenta» y «Cerrar sesión». |

Además, si el auditor escribe a mano una ruta del administrador, como `/admin/productos`, la pantalla lo devuelve a `/auditoria/bitacora`. Igual el servidor le responde 403 a todo lo que no sea leer: lo verifican la prueba `rutas-del-auditor.test.js` y la prueba de seguridad de `evidencias/seguridad/`.

Para que el filtro de familias de los reportes funcione, el auditor también puede leer la lista de familias del panel (`GET /api/catalogo/admin/familias`); sin eso, el servidor le respondía 403 y lo anotaba como acceso denegado.
