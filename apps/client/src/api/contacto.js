// Formulario de contacto de la tienda: el servidor lo manda al correo del negocio

import { pedir } from './clienteHttp.js'

/**
 * Envía { nombre, correo, asunto, mensaje }. Si faltan datos el servidor responde 400 con los
 * campos, y si ya se mandaron varios seguidos responde 429 con cuánto esperar.
 */
export function enviarMensajeDeContacto(mensaje) {
    return pedir('/api/contacto', { metodo: 'POST', cuerpo: mensaje })
}
