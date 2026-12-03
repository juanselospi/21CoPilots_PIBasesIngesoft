/**
 * Facade del módulo de contacto.
 */

import { ContactoService } from "./contacto.service.js";
import { ContactoController } from "./contacto.controller.js";
import { crearRutasDeContacto } from "./contacto.routes.js";
import { crearLimiteDeEnvios } from "./limite-de-envios.js";

export function crearModuloContacto({ enviadorDeCorreo, contacto }) {
  const servicio = new ContactoService({
    enviadorDeCorreo,
    correoDelNegocio: contacto.correoDelNegocio,
    limitePorPersona: crearLimiteDeEnvios({ maximo: contacto.mensajesPorPersona, ventanaMinutos: contacto.ventanaMinutos }),
    limiteEnTotal: crearLimiteDeEnvios({ maximo: contacto.mensajesEnTotal, ventanaMinutos: contacto.ventanaMinutos }),
  });
  const controlador = new ContactoController({ servicio });

  return { rutas: crearRutasDeContacto(controlador) };
}
