// Interfaz para mandar correos, asi el resto del servidor no sabe con que se mandan.
// El mensaje es { para, asunto, texto, html } y, si las respuestas van a otra persona, responderA

export class EnviadorDeCorreo {
  async enviar(_mensaje) {
    throw new Error("Sin implementar: enviar()");
  }
}
