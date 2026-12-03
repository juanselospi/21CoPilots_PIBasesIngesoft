/**
 * Capa de API del formulario de contacto: traduce HTTP a llamadas al servicio.
 */

export class ContactoController {
  #servicio;

  constructor({ servicio }) {
    this.#servicio = servicio;
  }

  // POST / con { nombre, correo, asunto, mensaje }. Responde 202 cuando el correo salió
  enviarMensaje = async (peticion, respuesta) => {
    await this.#servicio.enviarMensaje(peticion.body ?? {}, { origen: peticion.ip });
    respuesta.status(202).json({
      datos: { mensaje: "Recibimos su mensaje. Le responderemos al correo que indicó." },
    });
  };
}
