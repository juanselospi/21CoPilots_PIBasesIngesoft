/**
 * Catálogo de eventos de dominio.
 *
 * Los nombres viven en un solo archivo para que quien publica y quien se
 * suscribe no dependan de una cadena escrita a mano en dos lugares.
 *
 * Los valores van en snake_case y en español porque la bitácora los guarda
 * tal cual en admin.bitacora.
 */

export const EVENTOS = Object.freeze({
  /** RF-15: toda venta, por cualquier canal, mueve el inventario. */
  MOVIMIENTO_REGISTRADO: "movimiento_registrado",
  /** RF-16 / RN-04: existencias en el umbral o por debajo. */
  EXISTENCIAS_BAJAS: "existencias_bajas",

  /** RF-25 */
  PEDIDO_CONFIRMADO: "pedido_confirmado",
  /** RF-26 / RF-27 */
  ESTADO_DE_PEDIDO_CAMBIADO: "estado_pedido_cambiado",
  /** RF-28 / RN-15: las unidades regresan al inventario. */
  PEDIDO_CANCELADO: "pedido_cancelado",
  /** El administrador cambió las líneas de un pedido; va con el valor anterior y el nuevo. */
  PEDIDO_MODIFICADO: "pedido_modificado",
  /** Venta de otro canal o pedido que el administrador registró a mano (HU-09). */
  PEDIDO_CREADO_MANUAL: "pedido_creado_manual",

  /** RF-18: un producto pasa a descontinuado o vuelve a activo. */
  ESTADO_DE_PRODUCTO_CAMBIADO: "estado_producto_cambiado",
  /** Un producto sin historial se borró del catálogo. */
  PRODUCTO_ELIMINADO: "producto_eliminado",

  /** RF-51: cambio de precio, margen o descuento. */
  PARAMETRO_MODIFICADO: "parametro_modificado",
  /** Un administrador confirmó un pago pendiente (SINPE, contra entrega o efectivo). */
  PAGO_CONFIRMADO: "pago_confirmado",
  /** Un administrador rechazó un pago pendiente, con su motivo. */
  PAGO_RECHAZADO: "pago_rechazado",
  /** HU-28: cada cobro de un pedido (tarjeta, SINPE, contra entrega, crédito…) con su resultado, también el que rechaza la pasarela. */
  PAGO_REGISTRADO: "pago_registrado",
  /** HU-28: se emitió la factura de un pedido. */
  FACTURA_EMITIDA: "factura_emitida",

  /** HU-28: un producto nuevo desde el panel. */
  PRODUCTO_CREADO: "producto_creado",
  /** HU-28: cambió algo del producto que no es su precio (nombre, familia, contrapedido…). */
  PRODUCTO_MODIFICADO: "producto_modificado",
  /** HU-28: se importó la hoja de productos. */
  PRODUCTOS_IMPORTADOS: "productos_importados",
  /** HU-28: una familia nueva, un cambio que no es de precio o una familia borrada. */
  FAMILIA_CREADA: "familia_creada",
  FAMILIA_MODIFICADA: "familia_modificada",
  FAMILIA_ELIMINADA: "familia_eliminada",

  /** El propietario creó una cuenta de empleado. */
  EMPLEADO_CREADO: "empleado_creado",
  /** El propietario activó o desactivó la cuenta de un empleado. */
  ESTADO_DE_EMPLEADO_CAMBIADO: "estado_empleado_cambiado",
  /** El propietario creó una cuenta de auditor. */
  AUDITOR_CREADO: "auditor_creado",
  /** El propietario activó o desactivó la cuenta de un auditor. */
  ESTADO_DE_AUDITOR_CAMBIADO: "estado_auditor_cambiado",

  /** RNF-10: el 100 % de los intentos no autorizados debe registrarse. */
  ACCESO_DENEGADO: "acceso_denegado",

  /** HU-28: alguien entró con su correo y contraseña. */
  INICIO_DE_SESION: "inicio_sesion",
  /** HU-28: un intento de entrar que no funcionó; trae el motivo (MOTIVOS_DE_INICIO_FALLIDO). */
  INICIO_DE_SESION_FALLIDO: "inicio_sesion_fallido",
  /** HU-28: un correo llegó al máximo de intentos y queda bloqueado un rato. */
  INICIO_DE_SESION_BLOQUEADO: "inicio_sesion_bloqueado",
  /** HU-28: alguien cerró su sesión. */
  CIERRE_DE_SESION: "cierre_sesion",
});

/**
 * Por qué no se pudo entrar. Se guardan separados porque no es lo mismo
 * equivocarse de contraseña en una cuenta que existe que probar correos.
 */
export const MOTIVOS_DE_INICIO_FALLIDO = Object.freeze({
  CONTRASENA_INCORRECTA: "contrasena_incorrecta",
  CORREO_SIN_CUENTA: "correo_sin_cuenta",
  // La contraseña es correcta pero la cuenta ya no tiene acceso, como un empleado desactivado
  CUENTA_SIN_ACCESO: "cuenta_sin_acceso",
  // Mientras dura el bloqueo ni siquiera se revisa la contraseña
  DURANTE_EL_BLOQUEO: "durante_el_bloqueo",
});
