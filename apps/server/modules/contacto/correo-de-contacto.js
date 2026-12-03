// Arma el correo que le llega al negocio con un mensaje del formulario de contacto

const escapar = (valor) =>
  valor.replace(/[&<>"']/g, (caracter) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[caracter]);

export function correoDeContacto({ para, nombre, correo, asunto, mensaje }) {
  const texto = [
    "Mensaje recibido desde el formulario de contacto de la tienda.",
    "",
    `Nombre: ${nombre}`,
    `Correo: ${correo}`,
    `Asunto: ${asunto}`,
    "",
    mensaje,
    "",
    "Para contestar, responda este correo: la respuesta le llega a quien escribió.",
  ].join("\n");

  // Todo lo que escribió la persona se escapa: el correo no puede traer HTML ajeno
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#1c2b36;max-width:560px;margin:0 auto">
  <h1 style="font-size:20px;color:#0b2b3f">Mensaje desde la tienda</h1>
  <p><strong>Nombre:</strong> ${escapar(nombre)}<br>
  <strong>Correo:</strong> ${escapar(correo)}<br>
  <strong>Asunto:</strong> ${escapar(asunto)}</p>
  <p style="white-space:pre-wrap;border-left:3px solid #0a75ae;padding-left:12px">${escapar(mensaje)}</p>
  <p style="color:#51606c;font-size:13px">Para contestar, responda este correo: la respuesta le llega a quien escribió.</p>
</div>`;

  return { para, responderA: correo, asunto: `Contacto desde la tienda: ${asunto}`, texto, html };
}
