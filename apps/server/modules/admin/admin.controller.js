/**
 * Controlador de administración: traduce HTTP a llamadas al servicio.
 */

import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import {
  COOKIE_DE_SESION,
  borrarCookieDeSesion,
  escribirCookieDeSesion,
} from "../../shared/http/autenticacion.js";
import { aAdministrador, aAuditor, aUsuario, aResultadoDeImportacion, aRegistroDeBitacora } from "./admin.dto.js";
import { CAMPO_DEL_ARCHIVO } from "./importacion/recibir-excel.js";
import { RUTA_DE_LA_PLANTILLA } from "./importacion/columnas.js";
import { generarReporteDeRechazos } from "./importacion/reporte-de-rechazos.js";

export class AdminController {
  #servicio;
  #cookieSegura;

  constructor({ servicio, cookieSegura = false }) {
    this.#servicio = servicio;
    this.#cookieSegura = cookieSegura;
  }

  // POST / sesion con { correo, contrasena }
  iniciarSesion = async (peticion, respuesta) => {
    const correo = leerTexto(peticion.body?.correo);
    const contrasena = leerTexto(peticion.body?.contrasena);

    const faltantes = [];
    if (!correo) faltantes.push("correo");
    if (!contrasena) faltantes.push("contrasena");
    if (faltantes.length > 0) {
      throw new EntradaInvalida("Correo y contraseña son obligatorios.", faltantes);
    }

    const { token, venceEn, usuario } = await this.#servicio.iniciarSesion({
      correo,
      contrasena,
      ip: peticion.ip ?? null,
    });

    escribirCookieDeSesion(respuesta, token, venceEn, { segura: this.#cookieSegura });
    respuesta.status(201).json({ datos: aUsuario(usuario) });
  };

  // DELETE /sesion. Responde 204 aunque no hubiera sesión
  cerrarSesion = async (peticion, respuesta) => {
    await this.#servicio.cerrarSesion(peticion.cookies?.[COOKIE_DE_SESION], { ip: peticion.ip ?? null });
    borrarCookieDeSesion(respuesta, { segura: this.#cookieSegura });
    respuesta.status(204).end();
  };

  // GET / sesion del usuario de la cookie con la misma forma que al iniciar sesion
  consultarSesion = (peticion, respuesta) => {
    respuesta.json({ datos: aUsuario(peticion.usuario) });
  };

  // PATCH /contrasena con { contrasenaActual, contrasenaNueva }. Responde 204 y deja abierta solo esta sesión
  cambiarContrasena = async (peticion, respuesta) => {
    const { contrasenaActual, contrasenaNueva } = peticion.body ?? {};

    // Las contraseñas no se recortan: un espacio también es un carácter
    const faltantes = Object.entries({ contrasenaActual, contrasenaNueva })
      .filter(([, valor]) => typeof valor !== "string" || valor === "")
      .map(([campo]) => campo);
    if (faltantes.length > 0) {
      throw new EntradaInvalida("La contraseña actual y la nueva son obligatorias.", faltantes);
    }

    await this.#servicio.cambiarContrasena({
      correo: peticion.usuario.correo,
      contrasenaActual,
      contrasenaNueva,
      token: peticion.cookies?.[COOKIE_DE_SESION],
    });
    respuesta.status(204).end();
  };

  // POST /contrasena/recuperacion con { correo }. Responde 202 exista o no la cuenta
  solicitarRecuperacion = async (peticion, respuesta) => {
    const { enlace } = await this.#servicio.solicitarRecuperacion(peticion.body ?? {});
    respuesta.status(202).json({
      datos: {
        mensaje: "Si el correo está registrado, le llegará un enlace para crear una contraseña nueva.",
        // Solo con el correo simulado, para poder probarlo
        ...(enlace ? { enlace } : {}),
      },
    });
  };

  // POST /contrasena/restablecimiento/revision con { token }. Responde 204 si el enlace todavía sirve
  revisarEnlaceDeRecuperacion = async (peticion, respuesta) => {
    await this.#servicio.revisarEnlaceDeRecuperacion({ token: peticion.body?.token });
    respuesta.status(204).end();
  };

  // POST /contrasena/restablecimiento con { token, contrasenaNueva }. Responde 204
  restablecerContrasena = async (peticion, respuesta) => {
    const { token, contrasenaNueva } = peticion.body ?? {};
    await this.#servicio.restablecerContrasena({ token, contrasenaNueva });
    respuesta.status(204).end();
  };

  // GET /bitacora?entidad&entidadId&evento&correo&desde&hasta&pagina&limite
  listarBitacora = async (peticion, respuesta) => {
    const { registros, total, pagina, limite } = await this.#servicio.listarBitacora(peticion.query);
    respuesta.json({ datos: registros.map(aRegistroDeBitacora), meta: { total, pagina, limite } });
  };

  /**
   * POST /importaciones con el Excel. Responde 200 aunque haya filas rechazadas: el
   * resumen dice cuáles fueron y por qué.
   */
  importarExcel = async (peticion, respuesta) => {
    if (!peticion.file) {
      throw new EntradaInvalida(
        `Falta el archivo de Excel en el campo "${CAMPO_DEL_ARCHIVO}".`,
        [CAMPO_DEL_ARCHIVO]
      );
    }

    const resultado = await this.#servicio.importarCatalogo(peticion.file.buffer, { responsable: peticion.usuario.correo });
    const reporte =
      resultado.rechazadas.length > 0 ? await generarReporteDeRechazos(resultado.rechazadas) : null;

    respuesta.json({ datos: aResultadoDeImportacion(resultado, reporte) });
  };

  // POST /usuarios con { nombre, correo, contrasena }, solo el propietario
  crearEmpleado = async (peticion, respuesta) => {
    const cuenta = await this.#servicio.crearEmpleado(peticion.body ?? {}, { responsable: peticion.usuario.correo });
    respuesta.status(201).json({ datos: aAdministrador(cuenta) });
  };

  // GET /usuarios, solo el propietario
  listarAdministradores = async (_peticion, respuesta) => {
    const cuentas = await this.#servicio.listarAdministradores();
    respuesta.json({ datos: cuentas.map(aAdministrador) });
  };

  // PATCH /usuarios/:correo/activo con { activo }, solo el propietario
  cambiarActivo = async (peticion, respuesta) => {
    const cuenta = await this.#servicio.cambiarActivo(peticion.params.correo, peticion.body ?? {}, {
      responsable: peticion.usuario.correo,
    });
    respuesta.json({ datos: aAdministrador(cuenta) });
  };

  // POST /auditores con { nombre, correo, contrasena }, solo el propietario
  crearAuditor = async (peticion, respuesta) => {
    const cuenta = await this.#servicio.crearAuditor(peticion.body ?? {}, { responsable: peticion.usuario.correo });
    respuesta.status(201).json({ datos: aAuditor(cuenta) });
  };

  // GET /auditores, solo el propietario
  listarAuditores = async (_peticion, respuesta) => {
    const cuentas = await this.#servicio.listarAuditores();
    respuesta.json({ datos: cuentas.map(aAuditor) });
  };

  // PATCH /auditores/:correo/activo con { activo }, solo el propietario
  cambiarActivoDeAuditor = async (peticion, respuesta) => {
    const cuenta = await this.#servicio.cambiarActivoDeAuditor(peticion.params.correo, peticion.body ?? {}, {
      responsable: peticion.usuario.correo,
    });
    respuesta.json({ datos: aAuditor(cuenta) });
  };

  // GET / importaciones/ plantilla de descarga
  descargarPlantilla = (_peticion, respuesta, siguiente) => {
    respuesta.download(RUTA_DE_LA_PLANTILLA, "plantilla-de-productos.xlsx", (error) => {
      if (error) siguiente(error);
    });
  };
}

function leerTexto(valor) {
  return typeof valor === "string" && valor.trim() !== "" ? valor.trim() : null;
}
