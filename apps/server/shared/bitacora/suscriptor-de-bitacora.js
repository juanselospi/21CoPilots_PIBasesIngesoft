/**
 * Suscriptor de la bitácora (RF-52, RNF-10).
 *
 * Escucha los eventos que importan para auditar y los guarda en
 * admin.bitacora con quién, sobre qué, y el valor anterior y el nuevo.
 * Quien publica no sabe que existe; si guardar falla, el bus lo registra
 * en el log y la operación que publicó sigue igual.
 *
 * Cada registro va con el correo de quien hizo la acción o, en un intento
 * con un correo que no tiene cuenta, con el correo que se escribió (C-32).
 * Un evento sin ninguno de los dos no se guarda.
 *
 * La categoría la pone la base por el nombre del evento (026); un evento
 * cuyo nombre no lo dice la manda en `categoria`, como la factura.
 */

import { EVENTOS } from "../eventos/eventos-de-dominio.js";

export const EVENTOS_DE_LA_BITACORA = Object.freeze([
  EVENTOS.ACCESO_DENEGADO,
  EVENTOS.PARAMETRO_MODIFICADO,
  EVENTOS.ESTADO_DE_PRODUCTO_CAMBIADO,
  EVENTOS.PRODUCTO_ELIMINADO,
  EVENTOS.MOVIMIENTO_REGISTRADO,
  EVENTOS.EXISTENCIAS_BAJAS,
  EVENTOS.PEDIDO_CONFIRMADO,
  EVENTOS.PEDIDO_CANCELADO,
  EVENTOS.ESTADO_DE_PEDIDO_CAMBIADO,
  EVENTOS.PEDIDO_MODIFICADO,
  EVENTOS.PEDIDO_CREADO_MANUAL,
  EVENTOS.PAGO_CONFIRMADO,
  EVENTOS.PAGO_RECHAZADO,
  EVENTOS.PAGO_REGISTRADO,
  EVENTOS.FACTURA_EMITIDA,
  EVENTOS.PRODUCTO_CREADO,
  EVENTOS.PRODUCTO_MODIFICADO,
  EVENTOS.PRODUCTOS_IMPORTADOS,
  EVENTOS.FAMILIA_CREADA,
  EVENTOS.FAMILIA_MODIFICADA,
  EVENTOS.FAMILIA_ELIMINADA,
  EVENTOS.EMPLEADO_CREADO,
  EVENTOS.ESTADO_DE_EMPLEADO_CAMBIADO,
  EVENTOS.AUDITOR_CREADO,
  EVENTOS.ESTADO_DE_AUDITOR_CAMBIADO,
  EVENTOS.INICIO_DE_SESION,
  EVENTOS.INICIO_DE_SESION_FALLIDO,
  EVENTOS.INICIO_DE_SESION_BLOQUEADO,
  EVENTOS.CIERRE_DE_SESION,
]);

/**
 * @param guardar recibe { correoUsuario, correoIntentado, ip, categoria, evento, entidad, entidadId, valorAnterior, valorNuevo }
 * @returns una función que quita todas las suscripciones
 */
export function registrarSuscriptorDeBitacora(busDeEventos, { guardar }) {
  const quitar = EVENTOS_DE_LA_BITACORA.map((evento) =>
    busDeEventos.suscribir(evento, async (datos) => {
      const registro = aRegistro(evento, datos);
      if (registro) await guardar(registro);
    })
  );
  return () => quitar.forEach((quitarUna) => quitarUna());
}

/**
 * Los eventos de cambios ya traen entidad y valores; los demás (como la
 * alerta de existencias) se guardan con lo que traen como valor nuevo.
 */
export function aRegistro(evento, datos = {}) {
  const { correoUsuario, correoIntentado, ip, categoria, entidad, entidadId, valorAnterior, valorNuevo, ...resto } = datos;
  if (!correoUsuario && !correoIntentado) return null;

  const traeValores = valorAnterior !== undefined || valorNuevo !== undefined;
  return {
    correoUsuario: correoUsuario ?? null,
    correoIntentado: correoUsuario ? null : correoIntentado,
    ip: ip ?? null,
    ...(categoria ? { categoria } : {}),
    evento,
    entidad: entidad ?? (resto.sku ? "producto" : null),
    entidadId: entidadId ?? resto.sku ?? null,
    valorAnterior: valorAnterior ?? null,
    valorNuevo: traeValores ? (valorNuevo ?? null) : sinVacios(resto),
  };
}

const sinVacios = (objeto) => (Object.keys(objeto).length > 0 ? objeto : null);
