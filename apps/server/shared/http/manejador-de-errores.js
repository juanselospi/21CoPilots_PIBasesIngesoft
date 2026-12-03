/**
 * Traductor de errores a respuestas HTTP.
 *
 * Último eslabón de la cadena de middlewares. Es el único lugar
 * que decide códigos de estado, y nunca filtra la traza al cliente.
 */

const CODIGO_HTTP_POR_ERROR = {
  RECURSO_NO_ENCONTRADO: 404,
  REGLA_DE_NEGOCIO_VIOLADA: 409,
  PRODUCTO_EN_PEDIDO_ACTIVO: 409,
  NO_AUTENTICADO: 401,
  CREDENCIALES_INVALIDAS: 401,
  NO_AUTORIZADO: 403,
  ENTRADA_INVALIDA: 400,
  SIN_EXISTENCIAS: 409,
  PAGO_RECHAZADO: 402,
  DATO_DUPLICADO: 409,
  TOKEN_INVALIDO: 400,
  DEMASIADOS_INTENTOS: 429,
  DEMASIADOS_MENSAJES: 429,
  CORREO_NO_ENVIADO: 503,
};

/**
 * Restricciones de la base de datos que se dispararon. Son la segunda
 * línea de defensa: si llegan aquí, el servicio dejó pasar algo.
 * El mensaje es fijo para no exponer nombres de tablas ni columnas.
 */
const ERROR_DE_POSTGRES = {
  23001: { codigo: "REGISTRO_HISTORICO", mensaje: "Los registros históricos no se pueden modificar." }, // DD-16
  23503: { codigo: "REFERENCIA_INVALIDA", mensaje: "Los datos hacen referencia a un registro que no existe o que todavía se usa. Recargue la página e intente de nuevo." },
  23505: { codigo: "REGISTRO_DUPLICADO", mensaje: "Ya existe un registro con esos datos. Cambie el dato repetido e intente de nuevo." },
  23514: { codigo: "RESTRICCION_VIOLADA", mensaje: "Algunos datos no cumplen las reglas del sistema. Revíselos e intente de nuevo." },
};

export function manejadorDeErrores(error, _peticion, respuesta, _siguiente) {
  const dePostgres = ERROR_DE_POSTGRES[error?.code];
  if (dePostgres) {
    respuesta.status(409).json({ error: { ...dePostgres, detalles: null } });
    return;
  }

  // Un error de dominio conocido dice qué pasó aunque sea un 503, como un correo que no salió
  const conocido = CODIGO_HTTP_POR_ERROR[error?.codigo] !== undefined;

  if (!conocido) {
    console.error("Error no controlado:", error);
    respuesta.status(500).json({
      error: { codigo: "ERROR_INTERNO", mensaje: "Ocurrió un error inesperado. Intente de nuevo.", detalles: null },
    });
    return;
  }

  respuesta.status(CODIGO_HTTP_POR_ERROR[error.codigo]).json({
    error: { codigo: error.codigo, mensaje: error.message, detalles: error.detalles ?? null },
  });
}
