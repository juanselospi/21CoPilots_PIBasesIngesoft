/**
 * Formulario de contacto de la tienda (PB-04, RF-56): el mensaje le llega al
 * correo del negocio con el mismo enviador de la recuperación de contraseña.
 *
 * Dos límites para que no se use para llenar la bandeja: uno por quien
 * escribe (su IP) y otro para todos juntos.
 */

import { CorreoNoEnviado, DemasiadosMensajes } from "../../shared/errores/errores-de-dominio.js";
import { validarMensajeDeContacto } from "./validar-mensaje-de-contacto.js";
import { correoDeContacto } from "./correo-de-contacto.js";

const TODOS = "todos";

export class ContactoService {
  #enviadorDeCorreo;
  #correoDelNegocio;
  #porPersona;
  #enTotal;

  constructor({ enviadorDeCorreo, correoDelNegocio, limitePorPersona, limiteEnTotal }) {
    this.#enviadorDeCorreo = enviadorDeCorreo;
    this.#correoDelNegocio = correoDelNegocio;
    this.#porPersona = limitePorPersona;
    this.#enTotal = limiteEnTotal;
  }

  /**
   * Manda el mensaje al negocio. Solo cuentan los que salieron.
   * @throws {EntradaInvalida} con todos los campos que tienen problemas
   * @throws {DemasiadosMensajes} si quien escribe o todos juntos llegaron al límite
   * @throws {CorreoNoEnviado} si el servidor de correo no lo aceptó
   */
  async enviarMensaje(datos, { origen }) {
    const mensaje = validarMensajeDeContacto(datos);

    const espera = Math.max(this.#porPersona.segundosDeEspera(origen), this.#enTotal.segundosDeEspera(TODOS));
    if (espera > 0) throw new DemasiadosMensajes(espera);

    try {
      await this.#enviadorDeCorreo.enviar(correoDeContacto({ para: this.#correoDelNegocio, ...mensaje }));
    } catch (error) {
      // En el log va el motivo, nunca el mensaje de la persona
      console.error(`No se pudo enviar el mensaje de contacto al negocio: ${error.message}`);
      throw new CorreoNoEnviado();
    }

    this.#porPersona.registrar(origen);
    this.#enTotal.registrar(TODOS);
  }
}
