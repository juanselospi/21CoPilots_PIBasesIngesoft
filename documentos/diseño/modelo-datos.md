# Modelo de datos

**Proyecto:** DC Hobbies Cultura Geek Online · **Equipo:** Twenty One CoPilots
**Fuente de verdad:** las migraciones de `database/migraciones/`. El DDL completo se
genera con `npm run db:dump` en `database/schema.sql`, y las vistas de los reportes con
sus funciones y triggers, con `npm run db:dump:reportes` en `database/reportes.sql`.
**Documentos relacionados:** criterios de diseño en [`arquitectura.md`](arquitectura.md)
§ 9; diagrama EER actualizado en [`EER 21 CoPilots.drawio.xml`](EER%2021%20CoPilots.drawio.xml);
EER y mapeo del Sprint 0 al final de `documentos/requerimientos/sprint_0.pdf`.

Este documento cumple dos funciones que exige el curso: describir el modelo vigente
(diccionario de datos) y registrar **qué cambió respecto al Sprint 0 y por qué** (§ 4).

---

## 1. Visión general

La base de datos sigue el EER del equipo, con los ajustes de § 4. Tiene un esquema de
PostgreSQL por módulo del servidor (DD-11): solo el repositorio del módulo dueño
escribe en su esquema; las llaves foráneas entre esquemas sí se permiten.

| Esquema | Tablas | Migración |
|---|---|---|
| `usuarios` | `usuario`, `sesion`, `recuperacion` | `002_usuarios.sql`, `021_recuperacion_de_contrasena.sql` |
| `admin` | `administrador`, `bitacora`, `auditor` | `003_admin.sql`, `015_bitacora.sql`, `016_empleados.sql`, `026_bitacora_auditoria.sql`, `027_auditor.sql` |
| `clientes` | `cliente`, `cliente_telefono`, `credito` | `004_clientes.sql`, `014_pedidos_y_terminos.sql`, `017_creditos.sql`, `020_cliente_sin_cuenta.sql`, `027_auditor.sql` |
| `catalogo` | `familia`, `producto` | `005_catalogo.sql`, `011_familias.sql`, `012_estado_producto.sql`, `023_producto_eliminado.sql`, `025_existencia_minima.sql` |
| `inventario` | `producto_administra` | `006_inventario.sql`, `013_inventario.sql` |
| `pedidos` | `carrito`, `agrega`, `oferta`, `pedido`, `historial_estado`, `tarifa_envio` | `007_pedidos.sql`, `010_alinear_eer.sql`, `014_pedidos_y_terminos.sql`, `018_tarifas_de_envio.sql`, `022_telefono_del_destinatario.sql`, `024_integridad_historica.sql` |
| `pagos` | `pago` | `008_pagos_facturacion.sql`, `017_creditos.sql`, `028_confirmacion_de_pagos.sql` |
| `facturacion` | `factura`, `emisor` | `008_pagos_facturacion.sql`, `019_emisor_de_facturas.sql` |
| `reportes` | vistas `v_estado_pedido`, `v_lineas_venta`, `v_venta_por_producto`, `v_existencias`, `v_pedidos_por_cliente`, `v_registro_mercancia`, `v_saldo_credito` | `009_reportes.sql`, `011_familias.sql`, `013_inventario.sql`, `017_creditos.sql`, `023_producto_eliminado.sql`, `025_existencia_minima.sql`, `029_vista_lineas_venta.sql` |

En total son 21 tablas y 7 vistas, en 29 migraciones. `001_esquemas_y_utilidades.sql`
crea los esquemas y las funciones de los triggers técnicos. `public.esquema_version`
es del script de migraciones, no del modelo, y no aparece en `schema.sql`.

Convenciones: nombres en español, `snake_case` y sin tildes; **llaves naturales**
(el correo del usuario, el SKU del producto, el código de la oferta) y llaves
compuestas heredadas en las entidades débiles; montos en `NUMERIC(12,2)` dólares;
fechas en `TIMESTAMPTZ`; restricciones con nombre (`ck_…`, `ux_…`, `ix_…`) para que el
servidor pueda traducir cada error a un mensaje de negocio.

```mermaid
erDiagram
    USUARIO ||--o| ADMINISTRADOR : "es (traslapada)"
    USUARIO ||--o| CLIENTE : "es (traslapada)"
    USUARIO ||--o| AUDITOR : "es (disjunta, C-33)"
    ADMINISTRADOR ||--o{ AUDITOR : "Crea (C-33)"
    USUARIO ||--o{ SESION : "Necesita (RF-53)"
    USUARIO ||--o{ RECUPERACION : "Solicita (RF-54)"
    FAMILIA ||--o{ PRODUCTO : "Pertenece (C-15)"
    ADMINISTRADOR |o--o{ PEDIDO : "Registra (C-18)"
    CLIENTE ||--o{ CLIENTE_TELEFONO : "Teléfonos (multivaluado)"
    CLIENTE ||--o{ CARRITO : "Tiene (RN-14)"
    CARRITO ||--o{ AGREGA : Agrega
    PRODUCTO ||--o{ AGREGA : Agrega
    CARRITO ||--o| PEDIDO : Convierte
    OFERTA |o--o{ PEDIDO : Aplicar
    PEDIDO ||--|{ HISTORIAL_ESTADO : "Actualiza (RF-26)"
    PEDIDO ||--o{ PAGO : Necesita
    PAGO ||--o| FACTURA : "Respalda (RF-41)"
    ADMINISTRADOR ||--o{ PRODUCTO_ADMINISTRA : "Administrar (RF-13)"
    PRODUCTO ||--o{ PRODUCTO_ADMINISTRA : Administrar
    USUARIO |o--o{ BITACORA : "Registra (RF-52, C-32)"
    ADMINISTRADOR |o--o{ ADMINISTRADOR : "Crea (C-21)"
    CLIENTE ||--o{ CREDITO : "Tiene a favor (C-22)"
    PEDIDO |o--o{ CREDITO : Origina
    TARIFA_ENVIO {
        string modalidad PK
        decimal monto
    }
    EMISOR {
        boolean unica PK
        string razon_social
        string cedula_juridica
        string direccion
    }
```

`TARIFA_ENVIO` y `EMISOR` no tienen llaves foráneas: el pedido copia el monto de la
tarifa en `costo_entrega` y la factura lee los datos del emisor al mostrarse.

---

## 2. Diccionario de datos

Se listan las columnas con significado de negocio y las restricciones relevantes. El
detalle exacto está en las migraciones.

### 2.1 `usuarios`

`usuario` y `sesion` están en un esquema propio porque son de todos los usuarios,
clientes incluidos (C-14). Las escribe el módulo `admin`, que es el del inicio de
sesión.

**`usuario`** — cuentas para iniciar sesión (RF-50, RF-53).

| Columna | Descripción |
|---|---|
| `correo` | Llave primaria. Se guarda en minúsculas y sin espacios en los extremos (`ck_usuario_correo_normalizado`) |
| `contrasena` | Hash bcrypt; nunca la contraseña en texto plano (RNF-08) |
| `nombre` | Nombre para mostrar; no puede estar vacío |

El usuario no tiene columna de rol: es administrador si su correo está en
`admin.administrador`, cliente si está en `clientes.cliente`, o ambos, y auditor si
está en `admin.auditor`, que no se combina con los otros dos (§ 2.2).

**`sesion`** — sesiones iniciadas (RF-53), entidad débil de `usuario`. El navegador
guarda el token en una cookie `HttpOnly`; aquí solo se guarda su hash (`token_hash`,
único en `ux_sesion_token`) junto con `fecha_creacion` y `fecha_vencimiento`, que debe
ser posterior a la creación. Una sesión es válida si `fecha_vencimiento` no ha pasado.
Si se borra el usuario, se borran sus sesiones.

**`recuperacion`** — enlaces para recuperar la contraseña (RF-54, C-26), entidad débil
de `usuario`. Como en `sesion`, solo se guarda el hash del token (`token_hash`, llave
primaria), con `fecha_creacion` y `fecha_vencimiento`. `fecha_uso` queda en `NULL`
hasta que se usa: un enlace sirve una sola vez y solo antes de vencer. Si se borra el
usuario, se borran sus enlaces.

### 2.2 `admin` y `clientes`

**`admin.administrador`** — especialización de `usuario`. Su llave es
`correo_usuario`. Puede haber varios: un empleado es otra cuenta de administrador
(C-21), que puede todo lo del administrador salvo crear cuentas y configurar.

| Columna | Descripción |
|---|---|
| `correo_usuario` | Llave primaria y llave foránea a `usuario` |
| `es_propietario` | El dueño de la tienda; `false` por defecto. Un índice único parcial (`ux_administrador_propietario`) permite **un solo propietario** (RF-49). Para traspasarlo, primero se le quita al actual y después se asigna al nuevo |
| `creado_por` | Administrador que creó la cuenta; opcional (el propietario no tiene). Llave foránea a `administrador`, indexada; una cuenta no se crea a sí misma |
| `activo` | `true` por defecto. Una cuenta se desactiva en vez de borrarse; el propietario no se puede desactivar |

**`admin.auditor`** — especialización de `usuario` para el perfil de solo lectura de la
bitácora y los reportes (HU-30, C-33). Puede haber varios. Un auditor **no** puede ser
también administrador ni cliente: lo rechazan los triggers `tg_auditor_disjunto`,
`tg_administrador_disjunto_de_auditor` y `tg_cliente_disjunto_de_auditor`, con
`ck_auditor_disjunto`. Por eso las llaves foráneas a `administrador` y a `cliente`
también lo dejan fuera del inventario, los pedidos manuales y el carrito.

| Columna | Descripción |
|---|---|
| `correo_usuario` | Llave primaria y llave foránea a `usuario`; si se borra el usuario, se borra su perfil |
| `activo` | `true` por defecto; una cuenta se desactiva en vez de borrarse |
| `creado_por` | Administrador que creó la cuenta; obligatorio. Llave foránea a `administrador`, indexada |

**`admin.bitacora`** — registro de auditoría (RF-52, RNF-10, HU-28, C-20, C-32).
**Solo inserción.** Su llave es `id`, propia (C-32): así también caben los intentos con
un correo que no existe y los eventos sin usuario, como un pago que aprueba la
pasarela. No se puede borrar un usuario que tenga registros en la bitácora. Nunca se
guardan contraseñas, enlaces de recuperación ni comprobantes completos.

| Columna | Descripción |
|---|---|
| `id` | Llave primaria, autoincremental (`GENERATED ALWAYS AS IDENTITY`): quien inserta no la pone |
| `correo_usuario` | Quién; opcional, llave foránea a `usuario` (sigue el cambio de correo con `ON UPDATE CASCADE`) |
| `correo_intentado` | Lo que se escribió en un intento con un correo que no tiene cuenta; opcional y no en blanco. Nunca va junto con `correo_usuario` (`ck_bitacora_un_correo`) |
| `fecha` | Cuándo; toma `clock_timestamp()`, así dos registros de una transacción tienen horas distintas |
| `evento` | Qué pasó, por ejemplo `acceso_denegado` o `estado_pedido_cambiado`; no en blanco |
| `categoria` | `sesion`, `pago`, `pedido`, `inventario`, `catalogo`, `cuenta`, `seguridad` u `otro`. Si el servidor no la manda, la deduce del prefijo del evento la función `admin.categoria_de_evento` (trigger `tg_bitacora_categoria`); un evento sin categoría conocida queda como `otro` |
| `ip` | Desde dónde vino la petición (`INET`); opcional |
| `entidad`, `entidad_id` | Qué registro se tocó (por ejemplo `pedido` y su llave); opcionales e indexados juntos (`ix_bitacora_entidad`) |
| `valor_anterior`, `valor_nuevo` | El registro antes y después del cambio, en `JSONB`; opcionales |

`ix_bitacora_fecha` sirve para consultar por rango de fechas sin filtrar por usuario,
`ix_bitacora_usuario_fecha` para las consultas por usuario (era la llave hasta la 026) e
`ix_bitacora_categoria_fecha` para filtrar por categoría.

**`clientes.cliente`** — especialización de `usuario` con los datos del comprador
(RF-33).

| Columna | Descripción |
|---|---|
| `correo_usuario` | Llave primaria y llave foránea a `usuario`: todo cliente tiene cuenta |
| `cedula` | Obligatoria y única (`ux_cliente_cedula`), porque la factura la exige (RN-18) |
| `provincia`, `canton`, `distrito`, `direccion_exacta` | Dirección de entrega habitual, opcional, en cuatro partes (C-35): la provincia es una de las 7; van las cuatro llenas o ninguna, salvo las direcciones anteriores a la 030, que quedaron solo en `direccion_exacta` |
| `num_compras` | Contador para la escala de fidelidad (RF-34); 0 o más. El nivel no se guarda: se deriva de este número |
| `fecha_aceptacion_terminos` | Cuándo aceptó el cliente los términos y condiciones (RF-38, RNF-16, C-19); opcional |

En el EER, la dirección y "Teléfonos" forman el atributo compuesto "Datos de
contacto" del cliente.

Hay un cliente fijo, `venta.sin.cuenta@dchobbies.local`, para los pedidos manuales de
alguien sin cuenta (C-25): nadie puede iniciar sesión con él y su cédula es
`SIN-CUENTA`.

**`clientes.cliente_telefono`** — atributo multivaluado "Teléfonos" del EER. Llave
`(correo_usuario, telefono)`.

**`clientes.credito`** — crédito a favor del cliente (C-22): al quitar un producto de
un pedido ya pagado no se devuelve dinero, se otorga un crédito. **Solo inserción.**
Llave `(correo_cliente, fecha)`, con `fecha DEFAULT clock_timestamp()`.

| Columna | Descripción |
|---|---|
| `correo_cliente`, `fecha` | De quién es y cuándo se otorgó; forman la llave |
| `monto` | Mayor que 0 |
| `motivo` | Por qué se otorgó; obligatorio y no en blanco |
| `num_carrito_pedido` | Pedido que lo originó, si hay uno. Junto con `correo_cliente` es llave foránea a `pedidos.pedido`, así que solo puede ser un pedido del mismo cliente |

El crédito se usa como un pago más del pedido, con `metodo_pago = 'credito'` (§ 2.6);
si no alcanza, la diferencia se cobra en otro pago. El saldo no se guarda: lo calcula
`reportes.v_saldo_credito` (lo otorgado menos lo usado en pagos no rechazados).

**Especialización traslapada.** En el EER la especialización de Usuario en
Administrador y Cliente está marcada con "O": un mismo correo puede estar en
`administrador` y en `cliente` a la vez. Desde la migración 010 la base de datos ya no
lo impide: se quitó el trigger `verificar_usuario_disjunto` (C-23).

### 2.3 `catalogo`

**`familia`** — clase de productos (RF-02, C-15). Define la importación y el margen que
heredan sus productos; un cambio en la familia llega a todos los que heredan
([`requerimientos-profesor.md`](../sprint-02/requerimientos-profesor.md) § 7).

| Columna | Descripción |
|---|---|
| `nombre` | Llave primaria; no puede estar vacío |
| `descripcion` | Opcional |
| `importacion` | Porcentaje por aranceles que heredan sus productos (RN-01); 0 o más, 0 por defecto |
| `margen_ganancia` | Margen que heredan sus productos; admite negativos (RN-02), pero mayor que −100; 0 por defecto |
| `activa` | Si la familia está activa; `true` por defecto |

Una familia con productos no se puede borrar (llave foránea), y renombrarla se propaga a
sus productos (`ON UPDATE CASCADE`).

**`producto`**

| Columna | Descripción |
|---|---|
| `sku` | Llave primaria. Se guarda en mayúsculas y sin espacios en los extremos (RF-01, RF-59) |
| `nombre`, `descripcion`, `imagen`, `proveedor` | Datos generales; el nombre no puede estar vacío |
| `categoria` | Familia del producto: llave foránea a `familia.nombre` (RF-02). Indexada (`ix_producto_categoria`) |
| `item` | Costo del producto en dólares; 0 o más |
| `importacion` | Porcentaje por aranceles (RN-01); 0 o más. `NULL` = hereda el de su familia; un valor la sobrescribe |
| `margen_ganancia` | Porcentaje sobre el costo total; admite negativos para liquidación (RN-02), pero mayor que −100. `NULL` = hereda el de su familia; un valor lo sobrescribe |
| `tasa_impuesto` | Porcentaje de impuesto de venta, 13 por defecto (RES-06); entre 0 y 100 |
| `stock` | Existencias actuales; 0 o más (RN-13). Es la fila que se bloquea con `FOR UPDATE` al vender |
| `existencia_minima` | Umbral de la alerta de existencias bajas de este producto: entero de 0 o más, 2 por defecto; 0 = sin alerta. No se hereda de la familia (C-31, RF-16) |
| `contrapedido` | Si se puede pedir aunque no haya stock (RN-03, RF-23) |
| `estado` | `activo` (por defecto) o `descontinuado`: baja lógica que saca el producto del catálogo sin perder su historial y se puede revertir (RF-18, C-16). Indexada (`ix_producto_estado`) |

`importacion` y `margen_ganancia` no tienen valor por defecto: con un 0 por defecto, un
producto que no los indica sobrescribiría a su familia en vez de heredar.

El **costo total ya no es una columna**: desde la migración 011 depende de la familia, y
una columna generada no puede leer otra tabla. Se calcula como
`item × (1 + importacion efectiva / 100)` en el motor de precios y en
`reportes.v_existencias`.

El **precio de venta no se guarda** (DD-13): lo calcula el motor de precios a partir
de `item`, la importación y el margen efectivos (el del producto o, si es `NULL`, el de
su familia) y `tasa_impuesto` ([`formula-precio.md`](formula-precio.md)).

### 2.4 `inventario`

**`producto_administra`** — historial de entradas y salidas de mercancía (RF-13,
RF-15). **Solo inserción** (RF-19). Llave `(sku, fecha)` (C-17).

| Columna | Descripción |
|---|---|
| `sku` | Producto que entra o sale |
| `correo_administrador` | Quién registró el movimiento; llave foránea a `admin.administrador`. Puede ser nulo solo en las ventas en línea y las reposiciones, que no registra un administrador |
| `fecha` | Cuándo se registró. Forma parte de la llave `(sku, fecha)`; por defecto toma `clock_timestamp()`, así dos movimientos del mismo producto en una transacción no quedan con la misma hora |
| `cantidad` | Con signo: positiva es una entrada y negativa una salida; nunca 0 |
| `tipo` | Obligatorio: `ingreso`, `ajuste`, `venta_externa`, `venta_en_linea` o `reposicion` |
| `costo_unitario` | Costo de la mercancía en ese movimiento; 0 o más. Guarda el histórico de costos (RF-14) |
| `motivo` | Justificación del movimiento; obligatoria y no en blanco en los ajustes (RF-20) |

El saldo vigente está en `catalogo.producto.stock`; esta tabla explica cómo se llegó a
él. Un error se corrige con otro registro de signo contrario.

### 2.5 `pedidos`

**`carrito`** — carrito persistente del cliente (RN-14, RF-24), entidad débil de
`cliente`.

| Columna | Descripción |
|---|---|
| `correo_cliente`, `num_carrito` | Llave primaria; `num_carrito` es mayor que 0 |
| `estado_carrito` | `activo` o `convertido`. Solo un carrito activo por cliente (`ux_carrito_activo_por_cliente`) |
| `fecha_creacion`, `fecha_actualizacion` | La segunda la mantiene un trigger |
| `fecha_cierre` | Cuándo se convirtió en pedido. Un `CHECK` exige que solo la tengan los carritos convertidos |

**`agrega`** — productos agregados a un carrito; son también las líneas del pedido.
Llave `(correo_cliente, num_carrito, sku)`.

| Columna | Descripción |
|---|---|
| `cantidad_solicitada` | Mayor que 0 |
| `precio_unitario` | Precio sin impuesto, fijado al agregar (RF-25). Un cambio posterior en el costo o el margen no lo altera |
| `tasa_impuesto_aplicada` | Tasa de impuesto que se le aplicó; entre 0 y 100 |
| `nombre_producto`, `familia` | El nombre del producto y el de su familia el día de la venta (C-30). `familia` es texto, sin llave foránea: si la familia se renombra, la venta conserva el nombre viejo |
| `costo_unitario` | Costo total ese día: `item × (1 + importación / 100)`, con la importación propia o la heredada, redondeado a 2 decimales; 0 o más (C-30) |
| `margen_aplicado` | Margen que usó el motor de precios, propio o heredado (C-30) |
| `margen_familia` | Margen configurado en la familia ese día. El reporte 3 compara con él el margen obtenido, `(precio − costo) / costo` (C-30) |

Las cinco columnas de C-30 son los **datos de la venta**: van todas llenas o todas
vacías (`ck_agrega_datos_venta`). En un carrito sin pedido quedan vacías. Las llena la
base de datos con la función `pedidos.datos_de_venta(sku)`, en dos momentos: al crear
el pedido (trigger `tg_pedido_datos_de_venta`, sobre las líneas de su carrito) y al
agregar una línea a un pedido que ya existe, en una edición o una venta manual
(`tg_agrega_datos_de_venta`). Una vez llenas no cambian: el trigger
`tg_agrega_datos_venta_fijos` lo rechaza con `ck_agrega_datos_venta_fijos`. La
cantidad, el precio y el SKU (por `ON UPDATE CASCADE`) sí pueden cambiar. En las
líneas anteriores a la migración 024, el costo es el del último ingreso de inventario
antes de la venta (o el `item` de ese momento) y los márgenes son los de ese momento:
son aproximados.

**`oferta`** — descuentos que define el administrador (aprobado #10, RN-08, RN-09).

| Columna | Descripción |
|---|---|
| `codigo_oferta` | Llave primaria, en mayúsculas y sin espacios en los extremos |
| `nombre`, `descripcion` | Para mostrar |
| `fecha_inicio`, `fecha_fin` | Vigencia; el fin no puede ser anterior al inicio |
| `porcentaje_descuento` | Mayor que 0 y hasta 100 |
| `monto_minimo` | Monto mínimo de compra para aplicarla; 0 o más |
| `nivel_fidelidad_minimo` | Nivel mínimo del cliente para aplicarla; mayor que 0 |

**`pedido`** — entidad débil de `carrito` (relación «Convierte», 1 a 0..1): hereda su
llave `(correo_cliente, num_carrito)`, que identifica al pedido (RF-30).

| Columna | Descripción |
|---|---|
| `fecha_pedido_realizado` | Cuándo se confirmó (RF-25) |
| `fecha_entrega` | Opcional; no puede ser anterior a la del pedido |
| `modalidad_entrega` | `mensajero`, `uber_flash`, `correos_cr` o `entrega_personal` (RF-62) |
| `provincia`, `canton`, `distrito`, `direccion_exacta` | Dirección de entrega (RF-31), en cuatro partes con las mismas reglas que la del cliente (C-35); vacías con `entrega_personal` |
| `costo_entrega` | 0 o más (RF-62, RN-16) |
| `codigo_oferta` | Oferta aplicada, si hay una |
| `canal` | Por dónde llegó: `web` (por defecto), `whatsapp`, `facebook`, `telefono` o `presencial` (C-18) |
| `creado_por` | Administrador que registró un pedido manual; opcional. Llave foránea a `admin.administrador`, indexada (`ix_pedido_creado_por`) |
| `nombre_destinatario` | A nombre de quién va un pedido manual, si no es el cliente; opcional y no en blanco |
| `telefono_destinatario` | Teléfono de contacto de quien compra sin cuenta en un pedido manual; opcional y no en blanco (C-27) |

El pedido no guarda su estado ni sus montos: el estado sale del historial y los montos
de las líneas en `agrega`.

**`tarifa_envio`** — lo que cobra cada modalidad de entrega (C-24, RF-62, RN-16). Al
confirmar, el pedido copia el monto en `costo_entrega`, así que cambiar una tarifa no
toca los pedidos que ya existen.

| Columna | Descripción |
|---|---|
| `modalidad` | Llave primaria; los mismos cuatro valores que `pedido.modalidad_entrega` |
| `monto` | 0 o más; empieza en 0 hasta que el cliente defina las tarifas |

**`historial_estado`** — entidad débil de `pedido` (relación «Actualiza») con cada
cambio de estado (RF-26). **Solo inserción.** Su llave parcial es `(estado, fecha)`,
así que la llave es `(correo_cliente, num_carrito, estado, fecha)`: un pedido puede
volver a un estado en otra fecha, por ejemplo a «en disputa», que puede repetirse
(C-23). `estado` es `colocado`, `procesado`, `en_transito`, `finalizado`, `cancelado` o
`en_disputa` (RF-28, C-18); qué transición es legal lo decide el dominio. `fecha` es cuándo ocurrió el
cambio y por defecto toma `clock_timestamp()`, no `now()`: así dos cambios guardados
en la misma transacción no quedan con la misma hora. El estado vigente es el de la
fecha más reciente (`reportes.v_estado_pedido`).

### 2.6 `pagos` y `facturacion`

**`pagos.pago`** — cada intento de cobro de un pedido. Un pedido puede tener varios.

| Columna | Descripción |
|---|---|
| `num_referencia` | Llave primaria: la referencia que devuelve la pasarela |
| `fecha`, `monto` | El monto es 0 o más |
| `metodo_pago` | `tarjeta`, `sinpe_movil`, `efectivo`, `datafono`, `contra_entrega` o `credito` (C-22). Un pago con `credito` no puede pasar del saldo a favor del cliente: lo revisa el trigger `tg_pago_saldo_credito`, que responde con `ck_pago_saldo_credito` |
| `estado_pago` | `pendiente`, `aprobado` o `rechazado`. Un pago aprobado o rechazado ya no cambia de estado: lo impide el trigger `tg_pago_estado_cerrado` (C-29) |
| `correo_cliente`, `num_carrito` | El pedido que se cobra; tiene que existir |
| `num_comprobante` | El comprobante que da el cliente al pagar con SINPE Móvil; opcional y no en blanco (C-29) |
| `confirmado_por`, `fecha_confirmacion` | El administrador que confirmó o rechazó el pago y cuándo; van juntos, y un pago revisado ya no está pendiente (C-29) |
| `motivo_rechazo` | Solo en un pago rechazado; obligatorio si lo rechazó un administrador. La pasarela rechaza sin administrador ni motivo (C-29) |

**`facturacion.factura`** — respalda un pago (RF-41); un pago tiene a lo sumo una
factura (`ux_factura_pago`). Guarda `num_factura` (llave), `fecha_emision` y
`num_referencia`. Solo se guarda una factura emitida. El subtotal, el impuesto, el
descuento y el total se derivan de las líneas del pedido.

**No existe ninguna columna para datos de tarjeta** (RNF-09).

**`facturacion.emisor`** — los datos fiscales del negocio que salen en cada factura
(C-24, RF-41, RN-18). Tiene una sola fila: su llave `unica` solo puede ser `true`.

| Columna | Descripción |
|---|---|
| `razon_social`, `cedula_juridica`, `direccion` | Obligatorios; empiezan en «POR DEFINIR» hasta que el cliente los dé |

### 2.7 `reportes`

| Vista | Uso |
|---|---|
| `v_estado_pedido` | Estado vigente de cada pedido: el último registro de su historial (RF-26, RF-27) |
| `v_lineas_venta` | **Vista base de los reportes de ventas** (C-34): una fila por línea de los pedidos cuyo estado vigente no es `cancelado` (incluye `en_disputa`), de todos los canales. Trae el cliente (`correo_cliente`, `nombre_cliente`), el pedido (`num_carrito`, `canal`, `fecha` del pedido, `estado`), los datos de la línea guardados al vender (`sku`, `nombre_producto`, `familia`, `cantidad`, `precio_unitario`, `costo_unitario`, `margen_aplicado`, `margen_familia`, `tasa_impuesto`) y los montos sin impuesto: `venta = round(cantidad × precio_unitario, 2)`, `costo = round(cantidad × costo_unitario, 2)` y `utilidad = venta − costo`. Nada sale de `catalogo.producto` ni de `catalogo.familia`. Las ventas sin cuenta salen como el cliente «Venta sin cuenta» (C-25). Se filtra por `fecha`, que usa el índice `ix_pedido_fecha` |
| `v_venta_por_producto` | Ventas por producto y categoría, sin pedidos cancelados (RF-44, RF-45). Se filtra por `fecha_pedido_realizado` para el rango de fechas (RF-47). Desde la migración 029 lee de `v_lineas_venta`, con las mismas columnas: el producto y la categoría son los del día de la venta |
| `v_existencias` | Stock de cada producto con las entradas del precio; el precio lo calcula el servicio. La importación, el margen y el costo total son los efectivos (heredados de la familia si el producto no tiene valor propio), y `importacion_heredada` y `margen_heredado` dicen si se heredaron. No incluye los productos eliminados (C-28). Trae `existencia_minima` y `bajo_minimo`: un producto activo (incluidos los de contrapedido) con mínimo mayor que 0 y el stock en su mínimo o por debajo (C-31). Los descontinuados salen en la vista, pero nunca están bajo el mínimo |
| `v_pedidos_por_cliente` | Pedidos de cada cliente con fecha, modalidad, oferta, subtotal, impuesto, costo de entrega y estado (RF-46) |
| `v_registro_mercancia` | Entradas y salidas de mercancía con su fecha, responsable, tipo, costo unitario y motivo (RF-14, RF-19, RF-20) |
| `v_saldo_credito` | Crédito a favor de cada cliente: otorgado, usado y saldo (C-22) |

---

## 3. Qué garantiza la base de datos y qué no

Según DD-10, la base de datos garantiza **integridad** y el dominio decide las
**reglas de negocio**.

Además de las restricciones de cada tabla, `npm run db:test` verifica invariantes que
cruzan varias tablas y que por eso garantiza el servicio y no un `CHECK`:

- todo pedido viene de un carrito convertido;
- todo pedido tiene al menos un producto;
- el historial de cada pedido empieza en `colocado` (RF-26);
- solo se factura un pago aprobado (RF-41);
- un pedido en línea no tiene creador y uno manual sí (C-18);
- todo pedido en línea es de un cliente que aceptó los términos antes de comprar (RF-38);
- un pedido cancelado no vuelve a cambiar de estado (RN-15);
- si hay administradores, exactamente uno es el propietario (C-21);
- un crédito que viene de un pedido es de un pedido con un pago aprobado (C-22);
- toda línea de un pedido tiene sus datos de venta (C-30).

Un pago con crédito que pasa del saldo a favor sí lo rechaza la base de datos, con el
trigger `tg_pago_saldo_credito` (C-22). Los datos de la venta de cada línea también
los guarda la base de datos, con triggers, y no se pueden cambiar (C-30): así el
historial de ventas es el mismo para todos los canales.

La base de datos **no** decide:

- qué transiciones de estado del pedido son legales (RN-15);
- el precio de venta ni si una oferta aplica a un pedido (RN-01, RN-09);
- si un producto se muestra en el catálogo (RN-03);
- cuándo se dispara la alerta de existencias bajas (RN-04): la base guarda el mínimo de
  cada producto y `v_existencias` dice cuáles están bajo el mínimo (C-31), pero avisar
  solo cuando el stock cruza el mínimo lo decide el servidor;
- si un cliente de cierto nivel puede pagar contra entrega (RN-11).

Todo eso vive en los servicios de `apps/server/`, con sus pruebas unitarias.

---

## 4. Cambios respecto al Sprint 0

El punto de partida es el EER y el mapeo del Sprint 0 (páginas finales del SRS). La
base de datos sigue ese EER; los cambios son los mínimos que pide algún requerimiento
y ya están en el diagrama actualizado (`EER 21 CoPilots.drawio.xml`). Los IDs
coinciden con los del documento del Sprint 1, § 3.2.

| ID | Cambio | Justificación | Requerimientos |
|---|---|---|---|
| C-01 | **Producto:** Precio Venta y Precio Impuesto ya no se guardan; los calcula el motor de precios. | Son atributos derivados. Si se guardan, quedan desactualizados cada vez que cambia el costo o el margen, y la fórmula estaba en discusión (INC-05). Con el motor solo hay un lugar que calcula el precio. | RN-01, RF-03 a RF-05, INC-05 |
| C-02 | **Producto:** Costo Total pasa a ser una columna generada (`item × (1 + importacion / 100)`) y se agrega `tasa_impuesto` (13 % por defecto). | En el EER, Costo Total es un atributo compuesto de Item e Importación; como columna generada nunca puede contradecir a sus partes. La tasa se guarda para que cada línea del carrito fije la que se le aplicó. | RN-01, RES-06 |
| C-03 | **Montos en dólares** en vez de colones. | El PO confirmó el 1 de octubre que la tienda maneja dólares, y la hoja del cliente trae la columna `costo_usd`. | RNF-17 |
| C-04 | **Categoría como texto, sin subcategoría.** | El SRS (RF-02) y HU-03 hablaban de categoría y subcategoría, pero el EER del Sprint 0 ya tenía Categoría como atributo simple y la hoja real del cliente solo trae la «familia». | RF-02, RF-10 |
| C-05 | **Carrito:** llave `(correo_cliente, num_carrito)` como entidad débil de Cliente; se agregan Estado carrito (`activo` / `convertido`) y Fecha cierre; solo un carrito activo por cliente. | El EER del Sprint 0 ya dibujaba Carrito como entidad débil («Tiene»), pero el mapeo usaba un `CarritoId` propio. También hace falta saber qué carrito ya se convirtió en pedido. | RN-14, RF-24 |
| C-06 | **Pedido** pasa a ser entidad débil de Carrito (relación «Convierte», 1 a 0..1) y hereda su llave. Se elimina `NumeroPedido` y la tabla `PEDIDO_PRODUCTO` («Incluye»): las líneas del pedido son las de Agrega. | Todo pedido en línea nace de un carrito, y tener las mismas líneas en dos tablas era duplicar datos. Las ventas de otros canales (RF-17) también pasan por un carrito. | RF-25, RF-30, RF-17 |
| C-07 | **Agrega** guarda Precio unitario (sin impuesto) y Tasa impuesto aplicada. | El precio que se cobra queda fijo en la línea: si después cambia el margen o el costo, los pedidos ya hechos no cambian. | RF-25, RF-51 |
| C-08 | Entidad nueva **Oferta** (relación «Aplicar» con Pedido): vigencia, porcentaje, monto mínimo y nivel de fidelidad mínimo. | En la entrevista del 24/09 (punto 10) el cliente pidió poder ajustar los descuentos sin cambiar el sistema. Reemplaza el monto mínimo fijo de RN-09. | RN-08, RN-09, aprobado #10 |
| C-09 | Entidad nueva **Factura** («Respalda»: un pago tiene 0 o 1 factura). Subtotal, impuestos, descuento y total son derivados. | El SRS pide factura por cada pago aprobado y el EER no la tenía. | RF-41, RN-18 |
| C-10 | Entidad nueva **Sesión**, débil de Usuario: hash del token, fecha de creación y de vencimiento. | El inicio de sesión usa una cookie con un token aleatorio. Guardar solo su hash permite validar la sesión en cada petición sin exponer tokens si alguien lee la tabla. | RF-53, RNF-08 |
| C-11 | **Producto_Administra** (relación «Gestiona/Administrar»): la cantidad va con signo (distinta de 0), la llave incluye la fecha y es de solo inserción. | Así sirve para entradas y salidas de mercancía, y es un historial que no se puede editar. | RF-13, RF-15, RF-19 |
| C-12 | Entidad débil **Historial del estado** (relación «Actualiza» con Pedido): llave parcial `estado` y atributo `fecha`; `CHECK` con los estados de RF-26 más `cancelado`, solo inserción. El estado del pedido se lee de la vista `v_estado_pedido`. | El estado ya era un atributo derivado en el EER del Sprint 0; ahora queda acotado a los estados del SRS, se sabe cuándo ocurrió cada cambio y su historial no se puede alterar. | RF-26, RF-28 |
| C-13 | **Implementación física** (no cambia el EER): un esquema de PostgreSQL por módulo, restricciones con nombre, correo y SKU normalizados, índice que permite un solo administrador, triggers de solo inserción y vistas para los reportes. | Alinea la base de datos con los módulos del servidor, hace verificables RF-19 y RF-49, y permite que el servidor traduzca cada error a un mensaje de negocio. | RF-19, RF-49, RNF-19 |
| C-14 | **Usuario** y **Sesión** van en un esquema propio, `usuarios`, en vez de `admin`, creadas en `002_usuarios.sql`. | Las cuentas y sus sesiones son de todos los usuarios, clientes incluidos. En `admin` hacían pensar que todo usuario era administrador. | RF-50, RF-53 |
| C-15 | Entidad nueva **Familia** (`nombre` como llave, descripción, importación, margen de ganancia y si está activa); `producto.categoria` pasa a llave foránea a `familia.nombre`. El producto hereda la importación y el margen de su familia y puede sobrescribirlos (`NULL` en el producto = hereda). `costo_total` deja de ser columna generada y se calcula en el motor de precios. Reemplaza C-04. Migración 011 (A3, SCRUM-89). | El PDF del Sprint 2 pide administrar familias (ingresar, modificar, desactivar, eliminar y consultar) con características que pasan a sus productos, y un atributo no puede guardar eso. Según el profesor, que el porcentaje esté ligado a la familia es parte del diseño correcto del modelo relacional, con excepción por producto. Una columna generada no puede leer otra tabla. Abierto: si la importación también se hereda o solo el margen (Daniel); mientras tanto, las dos son heredables. | RF-02, RN-01, RN-02, PDF del Sprint 2, `requerimientos-profesor` § 7 |
| C-16 | **Producto:** se agrega Estado (`activo` por defecto o `descontinuado`); un descontinuado se puede reactivar. Un producto sin historial (sin filas en `agrega` ni en `producto_administra`) se puede eliminar físicamente; uno con historial no. Las llaves foráneas de `agrega` y `producto_administra` hacia `producto` son `NO ACTION` (el valor por defecto): rechazan el `DELETE` de un producto con historial. Migración 012 (A4, SCRUM-90). La regla de eliminar cambió con C-28. | Descontinuar saca el producto del catálogo sin perder su historial y lo distingue de uno agotado (opción (a) del documento del Sprint 1 § 2.8). El PDF del Sprint 2 exige poder eliminar un producto «teniendo en cuenta las relaciones»: las llaves foráneas impiden borrar uno con ventas o movimientos. | RF-18, PDF del Sprint 2 |
| C-17 | **Producto_Administra:** tipo de movimiento (`ingreso`, `ajuste`, `venta_externa`, `venta_en_linea` o `reposicion`), costo unitario (RF-14) y motivo obligatorio en los ajustes (RF-20); administrador opcional solo en ventas en línea y reposiciones; llave `(sku, fecha)` con `clock_timestamp()`. Migración 013 (A5, SCRUM-91). | El histórico de costos y el motivo de los ajustes no tenían dónde guardarse, y una venta en línea no la registra un administrador. Una columna nula no puede ser parte de la llave primaria, así que el administrador sale de ella. Cambia la llave de C-11. | RF-13, RF-14, RF-15, RF-19, RF-20, HU-07, HU-08 |
| C-18 | **Historial del estado:** el `CHECK` de estados admite `en_disputa`. **Pedido:** para los pedidos manuales se agregan el canal por el que llegó (`web` por defecto, `whatsapp`, `facebook`, `telefono` o `presencial`), quién lo creó (`creado_por`, llave foránea a `admin.administrador`) y el nombre del destinatario. Migración 014 (A6, SCRUM-92). | El cliente pidió un estado para pedidos con problemas, que se mantiene hasta resolverlo y queda en el historial. Un pedido que registra el administrador tiene que decir por dónde llegó, quién lo registró y a nombre de quién va. | RF-26, RF-28, `e2-6-10-2026` punto 1, `requerimientos-profesor` § 3 |
| C-19 | **Cliente:** se agrega la fecha de aceptación de los términos y condiciones (`fecha_aceptacion_terminos`). Migración 014 (A6, SCRUM-92). | La aceptación de términos con su fecha no tenía dónde guardarse. | RF-38, RNF-16 |
| C-20 | Entidad nueva **Bitácora** (`admin.bitacora`), de solo inserción: fecha, evento, entidad, identificador, valor anterior y valor nuevo. Llave `(correo_usuario, fecha)`, con `correo_usuario` obligatorio (llave foránea a `usuarios.usuario`) y `fecha DEFAULT clock_timestamp()`. Migración 015 (A7, SCRUM-93). | El EER no tenía dónde guardar los cambios auditables ni los accesos denegados. El profesor pidió el historial de cambios de los pedidos como control ante empleados malintencionados. `clock_timestamp()` evita que dos registros del mismo usuario en una transacción choquen. Solo se registran acciones de usuarios con sesión. La llave y el correo obligatorio cambiaron con C-32. | RF-52, RNF-10, `requerimientos-profesor` § 3 |
| C-21 | **Administrador:** puede haber varios. Se quita `ux_administrador_unico` y se agregan `es_propietario` (con índice único parcial: un solo dueño), `creado_por` y `activo`. Migración 016 (A8, SCRUM-94). | Un empleado es otra cuenta de administrador, no un rol nuevo; puede todo lo del administrador salvo crear cuentas y configurar, que son del propietario. Sigue habiendo un solo dueño. Cambia el índice de C-13. | RF-49, `e1-24-9-2026` punto 6, `e2-6-10-2026` punto 3 |
| C-22 | Entidad nueva **Crédito** (`clientes.credito`), débil de Cliente y de solo inserción: monto mayor que 0, motivo obligatorio y el pedido que lo originó (opcional). Llave `(correo_cliente, fecha)` con `clock_timestamp()`. Se usa como un pago con `metodo_pago = 'credito'`; el saldo lo calcula `reportes.v_saldo_credito` y un trigger impide usar más crédito del saldo. Migración 017 (A9, SCRUM-95). | Al quitar un producto de un pedido pagado no se devuelve dinero: se otorga un crédito, que cubre el total o una parte del siguiente pago, y la diferencia se cobra con otro medio. Una columna de saldo no puede bajar en una tabla de solo inserción, así que el saldo se deriva. Como pago, el uso queda ligado al pedido y a su factura sin otra tabla. | `requerimientos-profesor` § 6 |
| C-23 | **Especialización de Usuario** traslapada: se quita el trigger `verificar_usuario_disjunto`. **Historial del estado** sin Número de cambio, con llave parcial `(estado, fecha)`: la llave es `(correo_cliente, num_carrito, estado, fecha)`. Migración 010 (A2, SCRUM-88). | Alinea la base de datos con el EER, que marca la especialización con «O» y tiene el historial con solo estado y fecha. Una cuenta puede ser administrador y cliente y tiene los dos permisos. Con `estado` solo en la llave, un pedido no podría volver a «en disputa», que puede repetirse. Cambia la llave de C-12. | RF-26, `e2-6-10-2026` punto 1 |
| C-24 | Entidades nuevas **Tarifa de envío** (`pedidos.tarifa_envio`: modalidad como llave y monto, 0 o más; una fila por modalidad) y **Emisor** (`facturacion.emisor`: una sola fila con razón social, cédula jurídica y dirección; su llave `unica` solo puede ser `true`). Al confirmar, el pedido copia la tarifa en `costo_entrega`. Migraciones 018 (SCRUM-135) y 019 (SCRUM-134). La moneda del pago **no** se agregó: todo sigue en dólares (C-03) hasta que se defina si se aceptan otras. | Las tarifas y los datos fiscales se guardan en la base de datos y no en `.env`, para que el propietario los cambie sin tocar el servidor. Abierto: qué monedas se aceptan y el tipo de cambio; los montos de las tarifas, la razón social y la cédula jurídica (Daniel). | RF-41, RF-62, RN-16, RN-18, RNF-17 |
| C-25 | **Cliente para ventas sin cuenta:** una fila fija en `usuarios.usuario` y `clientes.cliente` (`venta.sin.cuenta@dchobbies.local`, cédula `SIN-CUENTA`) con una contraseña que nadie conoce. Un pedido manual para alguien sin cuenta va a su nombre y el nombre real queda en `nombre_destinatario`. Migración 020 (SCRUM-141). | El pedido necesita un cliente (la llave es el correo del cliente), pero quien compra en el local o por WhatsApp muchas veces no tiene cuenta y no se le puede pedir que se registre. Decidido el 05/11/2026 (I4). | RF-17, HU-09, `requerimientos-profesor` § 3 |
| C-26 | Entidad nueva **Recuperación** (`usuarios.recuperacion`), débil de Usuario: hash del token, fecha de creación, de vencimiento y de uso. Migración 021 (SCRUM-117). | El enlace para recuperar la contraseña necesita un token de un solo uso que vence. En una tabla aparte no se toca `usuario`, puede haber más de un enlace pedido y queda registro de cuándo se pidió y se usó cada uno. Decidido el 05/11/2026 (E4). | RF-54, RNF-08 |
| C-27 | **Teléfono de quien compra sin cuenta:** `telefono_destinatario` en `pedidos.pedido`, opcional. Migración 022 (SCRUM-144). | La cuenta de ventas sin cuenta (C-25) no tiene los datos de cada comprador; sin este campo no habría cómo contactarlo. | RF-17, HU-09 |
| C-28 | **Producto eliminado:** Estado admite también `eliminado`. Eliminar un producto ya no depende de su historial, sino de que no esté en un pedido sin finalizar (lo revisa el servidor). Sin historial se sigue borrando físicamente; con movimientos o con pedidos finalizados o cancelados queda `eliminado`: no sale en el panel, la tienda, los carritos ni en `reportes.v_existencias`, conserva su historial, no se reactiva y su SKU queda reservado. Cambia C-16. Migración 023 (HU-03, SCRUM-77). | El historial (movimientos de solo inserción y líneas de pedidos viejos) impedía eliminar casi cualquier producto, incluso los que solo tenían la carga inicial del Excel. Borrarlo físicamente rompería RF-19 y descuadraría los pedidos entregados y sus facturas, así que la eliminación es lógica. Decidido el 10/11/2026. | RF-18, RF-19, PDF del Sprint 2 |
| C-29 | **Confirmación de pagos:** `pagos.pago` guarda el número de comprobante (SINPE Móvil), quién confirmó o rechazó el pago (llave foránea a `admin.administrador`), cuándo y el motivo del rechazo. Un pago aprobado o rechazado no vuelve a cambiar de estado (trigger `tg_pago_estado_cerrado`). Migración 028 (SCRUM-223). | SINPE Móvil se aprobaba solo, sin comprobante, y el contra entrega quedaba pendiente sin forma de marcarlo como recibido, así que su factura nunca se emitía. Así el negocio revisa el comprobante contra su cuenta y queda constancia de quién lo hizo. Si hubo un error se registra otro pago, para no perder el rastro. | HU-32, RF-39, RF-41, retroalimentación de la demo del Sprint 2 |
| C-30 | **Agrega** guarda los datos de la venta: `nombre_producto` y `familia` (los nombres ese día, como texto y sin llave foránea), `costo_unitario` (item × (1 + importación), con la importación propia o la heredada), `margen_aplicado` (el que usó el motor de precios, propio o heredado) y `margen_familia` (el configurado en la familia ese día). Van todos llenos o todos vacíos (`ck_agrega_datos_venta`): vacíos en un carrito sin pedido, y los llenan triggers al confirmar la compra o al agregar una línea a un pedido que ya existe, con la función `pedidos.datos_de_venta(sku)`. Una vez llenos no cambian (`ck_agrega_datos_venta_fijos`). Las líneas anteriores se llenan con el costo del último ingreso de inventario antes de la venta (o el `item` actual) y con la importación y los márgenes actuales. Migración 024 (HU-27, SCRUM-178). | Integridad histórica: los reportes de ventas y márgenes no pueden cambiar porque después se modifique, renombre, descontinúe o elimine un producto o una familia. Se combinan las dos opciones del PDF: guardar los datos en la línea e impedir el borrado físico de lo que tiene ventas (C-28 y la llave foránea `producto.categoria`). Se guardan dos márgenes porque el reporte 3 compara el obtenido, `(precio − costo) / costo`, con el configurado en la familia, y un producto con margen propio daría una diferencia falsa. Con triggers sirve para todos los canales sin cambiar el servidor. Limitación: en las líneas anteriores a la 024, el costo y el margen son aproximados. Amplía C-07. | HU-27, HU-19, HU-20, PDF del Sprint 3 |
| C-31 | **Producto:** se agrega `existencia_minima`, entero de 0 o más, 2 por defecto, sin herencia de la familia. Un producto activo (incluidos los de contrapedido) está bajo el mínimo cuando `existencia_minima > 0` y `stock <= existencia_minima`; 0 significa «sin alerta». `reportes.v_existencias` agrega `existencia_minima` y `bajo_minimo`, que ya descarta los descontinuados. El servidor deja de usar el umbral fijo: las alertas (`GET /api/inventario/alertas`), el aviso de cada movimiento y la etiqueta «existencias bajas» del panel comparan con el mínimo de cada producto; `UMBRAL_EXISTENCIAS_BAJAS` queda como valor por defecto. Migración 025 (HU-23, SCRUM-188). | El umbral de la alerta de existencias era fijo en 2 unidades en la configuración del servidor, y el cliente pidió poder ajustarlo por producto (PB-29). Con 2 por defecto ninguna alerta de hoy cambia. El Excel no la trae: se edita en el panel. Abierto: si 2 es un buen valor por defecto (cliente). | HU-23, PB-29, RF-16, RN-04, RF-45 |
| C-32 | **Bitácora:** llave propia `id` (autoincremental); `correo_usuario` pasa a ser opcional y sigue con llave foránea a `usuarios.usuario`; se agregan `correo_intentado` (lo escrito en un intento con un correo que no existe; nunca junto con `correo_usuario`), `ip` (opcional) y `categoria` (`sesion`, `pago`, `pedido`, `inventario`, `catalogo`, `cuenta`, `seguridad` u `otro`), que la base deduce del nombre del evento si no viene (`admin.categoria_de_evento` y el trigger `tg_bitacora_categoria`). Se conserva un índice `(correo_usuario, fecha)` y se agrega otro `(categoria, fecha)`. Las filas que ya existían reciben su `id` y su categoría en la migración, con el trigger de solo inserción apagado solo para ese `UPDATE`. Sigue siendo de solo inserción. El servidor no cambia: inserta sin `id` ni `categoria`. Migración 026 (HU-28, SCRUM-193). Cambia C-20. | Los logs de auditoría tienen que registrar también los intentos de inicio de sesión con un correo que no existe, que no caben si el correo es llave foránea obligatoria y parte de la llave. La categoría permite filtrar la bitácora; la deduce la base para que el servidor actual siga funcionando, y `otro` evita perder el registro de un evento nuevo. Nunca se guardan contraseñas, enlaces de recuperación ni comprobantes completos. | HU-28, RF-52, RNF-10, PDF del Sprint 3 § b), requerimiento extra del 26/11/2026 |
| C-33 | Entidad nueva **Auditor** (`admin.auditor`), especialización de Usuario: `correo_usuario` (llave), `activo` (`true` por defecto) y `creado_por` (obligatorio, llave foránea a `admin.administrador`). Puede haber varios. Es **disjunta** con Administrador y Cliente: tres triggers rechazan que un auditor sea también administrador o cliente. La especialización administrador–cliente sigue traslapada (C-23). Migración 027 (HU-30, SCRUM-218). | Requerimiento extra del 26/11/2026: un tercer perfil que consulta la bitácora y los reportes sin cambiar nada. Como especialización, el rol sigue saliendo de la tabla donde está el usuario y no de una columna editable. Si fuera también administrador o cliente tendría sus permisos y dejaría de ser de solo lectura; además, así las llaves foráneas lo dejan fuera del inventario y del carrito. Se hizo con la propuesta: falta que el cliente confirme qué ve el auditor y quién crea su cuenta. El inicio de sesión del auditor es otra tarea (SCRUM-217). | HU-30, RF-52, requerimiento extra del 26/11/2026 |
| C-34 | **Vista base** `reportes.v_lineas_venta`: una fila por línea de los pedidos cuyo estado vigente no es `cancelado` (incluye «en disputa»), de todos los canales, con los datos guardados en la línea (C-30) y los montos sin impuesto: venta, costo y utilidad. `v_venta_por_producto` pasa a leer de ella, con las mismas columnas. Sin índices nuevos: `ix_pedido_fecha` alcanza. Migración 029 (SCRUM-174). | Todos los reportes leen de una sola fuente, así que suman lo mismo, y nunca de `catalogo.producto` ni de `catalogo.familia`, que cambian después de la venta; `v_venta_por_producto` tomaba el nombre y la categoría del producto actual. Las agrupaciones se hacen en la base de datos para cumplir los 5 segundos (RNF-03): con 100 000 líneas, la suma por familia de tres meses tarda 0,11 s y la de todo el histórico 0,15 s. | HU-18 a HU-22, HU-27, RNF-03 |
| C-35 | **Dirección por partes** en `clientes.cliente` y `pedidos.pedido`: `direccion` pasa a llamarse `direccion_exacta` y se agregan `provincia` (una de las 7: San José, Alajuela, Cartago, Heredia, Guanacaste, Puntarenas, Limón), `canton` y `distrito`. Van las cuatro llenas, o ninguna de las tres primeras (`ck_cliente_direccion_por_partes` y `ck_pedido_direccion_por_partes`). Las direcciones que ya existían quedan completas en `direccion_exacta`, sin las otras tres, y el cliente las completa la próxima vez que guarda sus datos. El servidor recibe y devuelve `direccion: { provincia, canton, distrito, exacta }`. Migración 030 (SCRUM-XX). | El registro, Mi cuenta, el checkout y Registrar venta pedían la dirección en un solo texto, y faltaban partes o venían en cualquier orden. Separadas se piden todas, la provincia sale de una lista y cada parte se puede filtrar o agrupar en un reporte. Las direcciones anteriores no se separan solas porque no se puede saber con seguridad qué parte es cuál. | RF-31, RF-37, HU-11, HU-12 |

C-15 a C-24 se decidieron el 26/10/2026 (SCRUM-87); C-25 a C-28 salieron del trabajo
del Sprint 2. Todas están en las migraciones 010 a 023, en el EER y en el mapeo
(`EER 21 CoPilots.drawio.xml`). C-29 salió de la retroalimentación de la demo del
Sprint 2 (migración 028). C-30 a C-32 y C-34 se decidieron el 29/11/2026
(SCRUM-171), para las migraciones 024 a 026 y 029; C-33 (migración 027) sigue la
propuesta del auditor, pendiente de confirmar con el cliente. C-35 (migración 030) salió
de la revisión del checkout del 02/12/2026.

### Lo que se conservó del prototipo

Las herramientas completas (migraciones con *checksum*, `reset`, `seed`, `dump`,
`new-migration`, `docker-compose.yml` y la guía) y varias ideas de modelado: el índice
único parcial para un solo carrito activo, el `CHECK` que liga el estado del carrito
con su fecha de cierre, el hash bcrypt de contraseñas y los productos de prueba que
cubren a propósito los casos del SRS.

---

## 5. Pendientes

Las decisiones abiertas que afectan al modelo son:

- si la importación también se hereda de la familia o solo el margen (Daniel; C-15);
- qué monedas se aceptan y, si se aceptan colones, de dónde sale el tipo de cambio
  (Daniel; C-24);
- los montos de las tarifas de envío, la razón social y la cédula jurídica (el PO los
  pide a Daniel; C-24);
- si 2 es un buen valor por defecto para la existencia mínima (Daniel; C-31);
- qué puede ver el auditor, quién crea su cuenta, si puede haber varios y si puede ser
  también cliente (Daniel; C-33). Mientras tanto: varios, creados por un administrador
  y sin ser administradores ni clientes.

El detalle está en
[`cambios-siguiente-sprint.md`](../requerimientos/cambios-siguiente-sprint.md). Cuando
se decida cada una, se agrega aquí su fila en § 4.

---

## 6. Cómo registrar un cambio al modelo

1. `npm run db:new -- descripcion` y escriba el SQL (nombres calificados por esquema).
2. Agregue aquí una fila en § 4 con el siguiente ID (`C-25`, …, o el que esté
   reservado para su migración), el cambio, la justificación y los requerimientos que
   lo motivan. Si la fila ya existe, complétela. Si cambia una tabla, actualice
   también § 2.
3. Si la migración agrega una restricción, agregue su prueba en `database/pruebas/`.
4. Actualice el diagrama EER (`EER 21 CoPilots.drawio.xml`) y el mapeo.
5. Corra `npm run db:reset`, `npm run db:test` y `npm run db:dump`, e incluya todo en
   el mismo Pull Request.
