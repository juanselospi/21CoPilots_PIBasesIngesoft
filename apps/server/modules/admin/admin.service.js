/**
 * Servicio de administración y seguridad.
 *
 * Falta implementar:
 *   - modificar precios, descuentos y márgenes
 *
 * A tener en cuenta:
 *   - Las contraseñas se guardan siempre con hash. Las nuevas siguen la
 *     política de seguridad/politica-de-contrasenas.js.
 */

import {
  CredencialesInvalidas,
  DatoDuplicado,
  DemasiadosIntentos,
  EntradaInvalida,
  RecursoNoEncontrado,
  ReglaDeNegocioViolada,
  TokenInvalido,
} from "../../shared/errores/errores-de-dominio.js";
import { CORREO_DE_VENTA_SIN_CUENTA } from "../../shared/cuentas/venta-sin-cuenta.js";
import { EVENTOS, MOTIVOS_DE_INICIO_FALLIDO as MOTIVOS } from "../../shared/eventos/eventos-de-dominio.js";
import { hashearContrasena, verificarContrasena } from "./seguridad/contrasenas.js";
import { exigirPoliticaDeContrasenas } from "./seguridad/politica-de-contrasenas.js";
import { validarCorreoDeRecuperacion } from "./seguridad/validar-recuperacion.js";
import { validarConsultaDeBitacora } from "./bitacora/validar-consulta-de-bitacora.js";
import { generarToken, hashearToken } from "./seguridad/tokens-de-sesion.js";
import { validarActivo, validarEmpleadoNuevo } from "./empleados/validar-empleado.js";
import { crearLimiteDeIntentos } from "./seguridad/limite-de-intentos.js";

// Si el correo no existe se compara igual contra este hash para que la respuesta tarde lo mismo y no se pueda adivinar qué correos existen.
// PD: Gracias profe Maeva por el TIP que nos dio en redes!!!
const HASH_DE_RELLENO = "$2a$10$1vuYiMqJwRihSl4xTujnxu7/C4bPZQcfg.BGDMjcFy7ox70upM9Ja";

export class AdminService {
  #repositorio;
  #busDeEventos;
  #duracionSesionMinutos;
  #renovarSesion;
  #importacionDeExcel;
  #recuperacion;
  #avisarEnlace;
  #intentos;

  constructor({
    repositorio,
    busDeEventos,
    duracionSesionMinutos = 25,
    renovarSesion = false,
    importacionDeExcel,
    recuperacion = { duracionMinutos: 30, urlDeLaTienda: "http://localhost:5173", devolverEnlace: false, esperaEntreEnlacesSegundos: 60 },
    // El modulo admin pasa aqui el envio del correo, sin eso el enlace sale en el log
    avisarEnlace = (correo, enlace) => console.info(`Enlace para recuperar la contraseña de ${correo}: ${enlace}`),
    limiteDeIntentos = crearLimiteDeIntentos(),
  }) {
    this.#repositorio = repositorio;
    this.#busDeEventos = busDeEventos;
    this.#duracionSesionMinutos = duracionSesionMinutos;
    this.#renovarSesion = renovarSesion;
    this.#importacionDeExcel = importacionDeExcel;
    this.#recuperacion = recuperacion;
    this.#avisarEnlace = avisarEnlace;
    this.#intentos = limiteDeIntentos;
  }

  // Valida las credenciales y abre la sesion, hace return del token para la cookie
  // Un correo con demasiados intentos fallidos queda bloqueado un rato, aunque luego mande la contraseña correcta
  // Cada intento queda en la bitácora (HU-28) con su motivo, nunca con la contraseña escrita
  async iniciarSesion({ correo, contrasena, ip = null }) {
    const correoNormalizado = normalizarCorreo(correo);
    const espera = this.#intentos.segundosDeBloqueo(correoNormalizado);
    if (espera > 0) {
      this.#auditarIntento(EVENTOS.INICIO_DE_SESION_FALLIDO, correoNormalizado, { ip, motivo: MOTIVOS.DURANTE_EL_BLOQUEO });
      throw new DemasiadosIntentos(espera);
    }

    const usuario = await this.#repositorio.buscarUsuarioPorCorreo(correoNormalizado);
    const contrasenaCorrecta = await verificarContrasena(
      contrasena,
      usuario?.contrasenaHash ?? HASH_DE_RELLENO
    );

    if (!usuario || !usuario.rol || !contrasenaCorrecta) {
      const motivo = !usuario
        ? MOTIVOS.CORREO_SIN_CUENTA
        : !contrasenaCorrecta
          ? MOTIVOS.CONTRASENA_INCORRECTA
          : MOTIVOS.CUENTA_SIN_ACCESO;
      this.#auditarIntento(EVENTOS.INICIO_DE_SESION_FALLIDO, correoNormalizado, { ip, motivo }, usuario);

      this.#intentos.registrarFallo(correoNormalizado);
      // El intento que llega al máximo ya avisa del bloqueo
      const bloqueo = this.#intentos.segundosDeBloqueo(correoNormalizado);
      if (bloqueo > 0) {
        this.#auditarIntento(EVENTOS.INICIO_DE_SESION_BLOQUEADO, correoNormalizado, { ip, segundos: bloqueo }, usuario);
        throw new DemasiadosIntentos(bloqueo);
      }
      throw new CredencialesInvalidas();
    }

    this.#intentos.olvidar(correoNormalizado);
    const sesion = await this.abrirSesion(usuario);
    this.#auditarIntento(EVENTOS.INICIO_DE_SESION, correoNormalizado, { ip, rol: usuario.rol }, usuario);
    return sesion;
  }

  /**
   * Publica un evento de sesión para la bitácora sin esperarlo, así la
   * respuesta tarda lo mismo exista o no la cuenta. Si no se sabe si el
   * correo tiene cuenta (durante un bloqueo no se busca), se averigua aparte.
   * Un correo con cuenta va en correoUsuario; uno sin cuenta, en correoIntentado.
   */
  #auditarIntento(evento, correo, { ip, ...valorNuevo }, usuario) {
    if (!this.#busDeEventos) return;
    const publicar = async () => {
      const dueno = usuario === undefined ? await this.#repositorio.buscarUsuarioPorCorreo(correo) : usuario;
      await this.#busDeEventos.publicar(evento, {
        ...(dueno ? { correoUsuario: dueno.correo } : { correoIntentado: correo }),
        ip,
        entidad: "sesion",
        entidadId: null,
        valorNuevo: Object.keys(valorNuevo).length > 0 ? valorNuevo : null,
      });
    };
    publicar().catch((error) => console.error(`No se pudo registrar ${evento} en la bitácora: ${error.message}`));
  }

  /**
   * Abre una sesión para alguien que ya se identificó. El registro de
   * clientes también la usa para dejar la sesión iniciada.
   */
  async abrirSesion(usuario) {
    await this.#repositorio.borrarSesionesVencidas(usuario.correo);

    const token = generarToken();
    const venceEn = this.#nuevoVencimiento();

    await this.#repositorio.crearSesion({
      correoUsuario: usuario.correo,
      tokenHash: hashearToken(token),
      venceEn,
    });

    const { contrasenaHash: _hash, ...datosDelUsuario } = usuario;
    return { token, venceEn, usuario: datosDelUsuario };
  }

  /**
   * Busca al dueño de la cookie, o null si no hay sesión vigente.
   * Con la renovación activa, una sesión que ya pasó la mitad de su duración
   * se extiende; `renovadaHasta` trae la fecha nueva para la cookie.
   */
  async identificarPorToken(token) {
    if (!token) return null;

    const tokenHash = hashearToken(token);
    const encontrado = await this.#repositorio.buscarUsuarioPorSesion(tokenHash);
    if (!encontrado) return null;

    const { venceEn, ...usuario } = encontrado;
    const quedanMs = new Date(venceEn) - Date.now();
    if (!this.#renovarSesion || quedanMs >= this.#duracionMs() / 2) {
      return { usuario, renovadaHasta: null };
    }

    const renovadaHasta = this.#nuevoVencimiento();
    await this.#repositorio.extenderSesion(tokenHash, renovadaHasta);
    return { usuario, renovadaHasta };
  }

  // Sin token no hay nada que borrar, así que cerrar dos veces no es un error
  async cerrarSesion(token, { ip = null } = {}) {
    if (!token) return;
    const correo = await this.#repositorio.borrarSesion(hashearToken(token));
    if (correo) this.#auditarIntento(EVENTOS.CIERRE_DE_SESION, correo, { ip }, { correo });
  }

  /**
   * Cambia la contraseña de quien tiene la sesión. La sesión desde la que
   * se cambia sigue abierta y las demás se cierran.
   */
  async cambiarContrasena({ correo, contrasenaActual, contrasenaNueva, token }) {
    const usuario = await this.#repositorio.buscarUsuarioPorCorreo(correo);
    const actualCorrecta = usuario && (await verificarContrasena(contrasenaActual, usuario.contrasenaHash));
    if (!actualCorrecta) {
      throw new EntradaInvalida("La contraseña actual no es correcta.", ["contrasenaActual"]);
    }

    exigirPoliticaDeContrasenas(contrasenaNueva, "contrasenaNueva");

    await this.#repositorio.cambiarContrasena({
      correo: usuario.correo,
      contrasenaHash: await hashearContrasena(contrasenaNueva),
      sesionQueSeQueda: hashearToken(token),
    });
  }

  /**
   * RF-54: crea el enlace para cambiar la contraseña y lo "envía". La
   * respuesta es la misma exista o no el correo, para no revelar cuáles
   * tienen cuenta; con el correo simulado trae el enlace para poder probarlo.
   * @returns `{ enlace }`, con null si no hay que devolverlo
   */
  async solicitarRecuperacion(datos) {
    const correo = validarCorreoDeRecuperacion(datos);
    const usuario = await this.#repositorio.buscarUsuarioPorCorreo(correo);
    // Una cuenta desactivada no tiene rol, y la de ventas sin cuenta no es de nadie
    if (!usuario?.rol || usuario.correo === CORREO_DE_VENTA_SIN_CUENTA) return { enlace: null };

    const token = generarToken();
    const creada = await this.#repositorio.crearRecuperacion({
      correoUsuario: usuario.correo,
      tokenHash: hashearToken(token),
      venceEn: new Date(Date.now() + this.#recuperacion.duracionMinutos * 60 * 1000),
      esperaSegundos: this.#recuperacion.esperaEntreEnlacesSegundos,
    });
    // Si acaba de pedir uno no se manda otro, asi nadie le llena la bandeja a alguien
    if (!creada) return { enlace: null };

    const enlace = `${this.#recuperacion.urlDeLaTienda}/restablecer?token=${token}`;
    this.#avisarSinEsperar(usuario.correo, enlace);
    return { enlace: this.#recuperacion.devolverEnlace ? enlace : null };
  }

  // No se espera el envio: si no, las cuentas que existen tardarian mas y se notaria cuales son.
  // Si falla solo se avisa en el log, sin el enlace, porque la respuesta tiene que ser la misma
  #avisarSinEsperar(correo, enlace) {
    Promise.resolve()
      .then(() => this.#avisarEnlace(correo, enlace))
      .catch((error) => console.error(`No se pudo enviar el correo de recuperacion a ${correo}: ${error.message}`));
  }

  /**
   * Se llama al abrir el enlace, para avisar antes de que la persona escriba
   * la contraseña nueva. No gasta el enlace.
   * @throws {TokenInvalido} si el enlace no existe, ya se usó o venció
   */
  async revisarEnlaceDeRecuperacion({ token }) {
    if (typeof token !== "string" || token.trim() === "") throw new TokenInvalido();
    const vigente = await this.#repositorio.enlaceDeRecuperacionVigente(hashearToken(token.trim()));
    if (!vigente) throw new TokenInvalido();
  }

  /**
   * Cambia la contraseña con el token del enlace, una sola vez. Primero se
   * revisa la contraseña nueva, así un enlace no se gasta por un error al
   * escribirla. Cierra todas las sesiones de la cuenta.
   * @throws {TokenInvalido} si el enlace no existe, ya se usó o venció
   */
  async restablecerContrasena({ token, contrasenaNueva }) {
    exigirPoliticaDeContrasenas(contrasenaNueva, "contrasenaNueva");
    if (typeof token !== "string" || token.trim() === "") throw new TokenInvalido();

    const correo = await this.#repositorio.restablecerContrasena({
      tokenHash: hashearToken(token.trim()),
      contrasenaHash: await hashearContrasena(contrasenaNueva),
    });
    if (!correo) throw new TokenInvalido();
  }

  // Importa la hoja de productos; en la bitácora queda el resumen, no cada fila
  async importarCatalogo(archivo, { responsable = null } = {}) {
    const resultado = await this.#importacionDeExcel.importar(archivo);
    await this.#busDeEventos?.publicar(EVENTOS.PRODUCTOS_IMPORTADOS, {
      correoUsuario: responsable,
      entidad: "importacion",
      entidadId: null,
      valorAnterior: null,
      valorNuevo: {
        leidas: resultado.leidas,
        importadas: resultado.importadas,
        actualizadas: resultado.actualizadas,
        rechazadas: resultado.rechazadas.length,
      },
    });
    return resultado;
  }

  // Lo llama el suscriptor de la bitácora con cada evento que hay que guardar
  async registrarEnBitacora(registro) {
    await this.#repositorio.registrarEnBitacora(registro);
  }

  /** RF-52: la bitácora para el panel, con el total para paginar. */
  async listarBitacora(consulta) {
    const filtros = validarConsultaDeBitacora(consulta);
    const { registros, total } = await this.#repositorio.listarBitacora(filtros);
    return { registros, total, pagina: filtros.pagina, limite: filtros.limite };
  }

  /**
   * El propietario crea la cuenta de un empleado. Es otra cuenta de
   * administrador: entra al panel igual, salvo crear cuentas y configurar.
   * @throws {DatoDuplicado} si el correo ya tiene una cuenta
   */
  async crearEmpleado(datos, { responsable }) {
    const { nombre, correo, contrasena } = validarEmpleadoNuevo(datos);

    const creado = await this.#repositorio.crearEmpleado({
      nombre,
      correo,
      contrasenaHash: await hashearContrasena(contrasena),
      creadoPor: responsable,
    });
    if (!creado) throw new DatoDuplicado("Ya existe una cuenta con ese correo.", ["correo"]);

    await this.#busDeEventos.publicar(EVENTOS.EMPLEADO_CREADO, {
      correoUsuario: responsable,
      entidad: "administrador",
      entidadId: correo,
      valorAnterior: null,
      valorNuevo: { nombre, activo: true },
    });
    return this.#repositorio.buscarAdministrador(correo);
  }

  async listarAdministradores() {
    return this.#repositorio.listarAdministradores();
  }

  /**
   * Activa o desactiva la cuenta de un empleado. La cuenta no se borra para
   * no perder quién hizo qué; al desactivarla se cierran sus sesiones.
   */
  async cambiarActivo(correo, datos, { responsable }) {
    const activo = validarActivo(datos);
    const cuenta = await this.#repositorio.buscarAdministrador(normalizarCorreo(correo));
    if (!cuenta) throw new RecursoNoEncontrado("la cuenta de administrador", correo);
    if (cuenta.esPropietario) {
      throw new ReglaDeNegocioViolada("La cuenta del propietario no se puede desactivar.", "RF-49");
    }
    if (cuenta.activo === activo) return cuenta;

    await this.#repositorio.cambiarActivo(cuenta.correo, activo);
    await this.#busDeEventos.publicar(EVENTOS.ESTADO_DE_EMPLEADO_CAMBIADO, {
      correoUsuario: responsable,
      entidad: "administrador",
      entidadId: cuenta.correo,
      valorAnterior: { activo: cuenta.activo },
      valorNuevo: { activo },
    });
    return { ...cuenta, activo };
  }

  /**
   * El propietario crea la cuenta de un auditor: revisa la bitácora y los
   * reportes y no puede cambiar nada. Se piden los mismos datos que a un
   * empleado.
   * @throws {DatoDuplicado} si el correo ya tiene una cuenta
   */
  async crearAuditor(datos, { responsable }) {
    const { nombre, correo, contrasena } = validarEmpleadoNuevo(datos);

    const creado = await this.#repositorio.crearAuditor({
      nombre,
      correo,
      contrasenaHash: await hashearContrasena(contrasena),
      creadoPor: responsable,
    });
    if (!creado) throw new DatoDuplicado("Ya existe una cuenta con ese correo.", ["correo"]);

    await this.#busDeEventos.publicar(EVENTOS.AUDITOR_CREADO, {
      correoUsuario: responsable,
      entidad: "auditor",
      entidadId: correo,
      valorAnterior: null,
      valorNuevo: { nombre, activo: true },
    });
    return this.#repositorio.buscarAuditor(correo);
  }

  async listarAuditores() {
    return this.#repositorio.listarAuditores();
  }

  /** Activa o desactiva un auditor; al desactivarlo se cierran sus sesiones. */
  async cambiarActivoDeAuditor(correo, datos, { responsable }) {
    const activo = validarActivo(datos);
    const cuenta = await this.#repositorio.buscarAuditor(normalizarCorreo(correo));
    if (!cuenta) throw new RecursoNoEncontrado("la cuenta de auditor", correo);
    if (cuenta.activo === activo) return cuenta;

    await this.#repositorio.cambiarActivoDeAuditor(cuenta.correo, activo);
    await this.#busDeEventos.publicar(EVENTOS.ESTADO_DE_AUDITOR_CAMBIADO, {
      correoUsuario: responsable,
      entidad: "auditor",
      entidadId: cuenta.correo,
      valorAnterior: { activo: cuenta.activo },
      valorNuevo: { activo },
    });
    return { ...cuenta, activo };
  }

  #duracionMs() {
    return this.#duracionSesionMinutos * 60 * 1000;
  }

  #nuevoVencimiento() {
    return new Date(Date.now() + this.#duracionMs());
  }
}

// El correo se guarda y busca igual en minusculas y sin espacios
const normalizarCorreo = (correo) => correo.trim().toLowerCase();
