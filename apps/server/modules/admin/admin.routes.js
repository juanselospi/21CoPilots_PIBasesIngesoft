/**
 * Rutas de administración.
 *
 * Iniciar sesión y recuperar la contraseña son públicas, así que no se
 * puede poner exigirRol en todo el router: cada ruta protegida lo lleva.
 *
 * POST   /sesion
 * GET    /sesion
 * DELETE /sesion
 * PATCH  /contrasena
 * POST   /contrasena/recuperacion     pública
 * POST   /contrasena/restablecimiento pública, con el token del enlace
 * POST   /contrasena/restablecimiento/revision pública, revisa el enlace sin gastarlo
 * POST   /usuarios                 solo el propietario
 * GET    /usuarios                 solo el propietario
 * PATCH  /usuarios/:correo/activo  solo el propietario
 * POST   /auditores                 solo el propietario
 * GET    /auditores                 solo el propietario
 * PATCH  /auditores/:correo/activo  solo el propietario
 * PATCH  /parametros
 * GET    /bitacora                 administrador o auditor
 * POST   /importaciones
 * GET    /importaciones/plantilla
 *
 */

import { Router } from "express";
import { asincrono } from "../../shared/http/envoltura-async.js";
import { exigirSesion } from "../../shared/http/autenticacion.js";
import { ROLES } from "../../shared/http/autorizacion-por-rol.js";

export function crearRutasDeAdmin(controlador, { exigirRol, exigirPropietario, recibirExcel }) {
  const rutas = Router();
  const soloAdministrador = [exigirSesion, exigirRol(ROLES.ADMINISTRADOR)];
  // Los empleados también son administradores, pero no crean cuentas
  const soloPropietario = [exigirSesion, exigirPropietario];
  // El auditor solo lee: entra a lo que no cambia datos
  const administradorOAuditor = [exigirSesion, exigirRol(ROLES.ADMINISTRADOR, ROLES.AUDITOR)];

  rutas.post("/sesion", asincrono(controlador.iniciarSesion));

  // Cualquier rol puede consultar su propia sesion si la tiene
  rutas.get("/sesion", exigirSesion, controlador.consultarSesion);
  rutas.delete("/sesion", asincrono(controlador.cerrarSesion));

  // Cualquier usuario con sesión cambia la suya
  rutas.patch("/contrasena", exigirSesion, asincrono(controlador.cambiarContrasena));

  // Quien olvidó la contraseña no tiene sesión
  rutas.post("/contrasena/recuperacion", asincrono(controlador.solicitarRecuperacion));
  rutas.post("/contrasena/restablecimiento", asincrono(controlador.restablecerContrasena));
  // El token va en el cuerpo y no en la URL para que no quede en los registros
  rutas.post("/contrasena/restablecimiento/revision", asincrono(controlador.revisarEnlaceDeRecuperacion));

  // Primero se revisan la sesión y el rol, después se recibe el archivo para no cargar en memoria lo que mande alguien sin permiso
  rutas.post(
    "/importaciones",
    ...soloAdministrador,
    recibirExcel,
    asincrono(controlador.importarExcel)
  );
  rutas.get("/importaciones/plantilla", ...soloAdministrador, controlador.descargarPlantilla);

  rutas.get("/bitacora", ...administradorOAuditor, asincrono(controlador.listarBitacora));

  rutas.post("/usuarios", ...soloPropietario, asincrono(controlador.crearEmpleado));
  rutas.get("/usuarios", ...soloPropietario, asincrono(controlador.listarAdministradores));
  rutas.patch("/usuarios/:correo/activo", ...soloPropietario, asincrono(controlador.cambiarActivo));

  rutas.post("/auditores", ...soloPropietario, asincrono(controlador.crearAuditor));
  rutas.get("/auditores", ...soloPropietario, asincrono(controlador.listarAuditores));
  rutas.patch("/auditores/:correo/activo", ...soloPropietario, asincrono(controlador.cambiarActivoDeAuditor));

  return rutas;
}
