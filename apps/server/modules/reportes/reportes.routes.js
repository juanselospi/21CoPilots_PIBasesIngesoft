/**
 * Rutas de reportes. Solo leen, así que además del administrador las ve el
 * auditor (RNF-10).
 *
 *   GET /         los reportes disponibles y los filtros de cada uno
 *   GET /:clave   un reporte; desde y hasta son obligatorios
 */

import { Router } from "express";
import { asincrono } from "../../shared/http/envoltura-async.js";
import { exigirSesion } from "../../shared/http/autenticacion.js";
import { ROLES } from "../../shared/http/autorizacion-por-rol.js";

export function crearRutasDeReportes(controlador, { exigirRol }) {
  const rutas = Router();

  // Primero la sesión: sin ella la respuesta tiene que ser 401, no 403.
  // Un cliente que lo intenta queda en la bitácora por exigirRol.
  rutas.use(exigirSesion, exigirRol(ROLES.ADMINISTRADOR, ROLES.AUDITOR));

  rutas.get("/", asincrono(controlador.listar));
  rutas.get("/:clave", asincrono(controlador.generar));

  return rutas;
}
