/**
 * Rutas del formulario de contacto, montadas en /api/contacto.
 *
 * POST   /     pública
 */

import { Router } from "express";
import { asincrono } from "../../shared/http/envoltura-async.js";

export function crearRutasDeContacto(controlador) {
  const rutas = Router();
  rutas.post("/", asincrono(controlador.enviarMensaje));
  return rutas;
}
