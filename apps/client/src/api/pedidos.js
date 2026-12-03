// Llamadas al servidor para finalizar la compra (modalidades de entrega, confirmar el pedido y la factura)
// y para administrar los pedidos desde el panel.

import { pedir } from './clienteHttp.js'

// Las modalidades con su costo: { modalidad, nombre, costo, exigeDireccion }. Es pública.
export function listarModalidades({ signal } = {}) {
    return pedir('/api/pedidos/modalidades', { signal })
}

/**
 * Convierte el carrito en un pedido y lo cobra, todo o nada.
 * Con `usarCredito` primero se usa el saldo a favor; si alcanza, `metodoPago` puede ir en null.
 * Con SINPE Móvil va `numComprobante` y el pago queda pendiente hasta que la tienda lo confirma.
 * Si el pago se rechaza responde 402 y el carrito queda igual, también el saldo.
 * Si ya no alcanzan las existencias responde 409 con el código SIN_EXISTENCIAS.
 */
export function confirmarPedido({ modalidadEntrega, direccion, metodoPago, datosTarjeta, numComprobante = null, usarCredito = false }) {
    return pedir('/api/pedidos', {
        metodo: 'POST',
        cuerpo: { modalidadEntrega, direccion, metodoPago, datosTarjeta, numComprobante, usarCredito },
    })
}

// La factura de un pedido del cliente. Si todavía no tiene (contra entrega) el servidor responde 404.
export function obtenerFactura(numCarrito, { signal } = {}) {
    return pedir(`/api/pedidos/${encodeURIComponent(numCarrito)}/factura`, { signal })
}

// Los pedidos del cliente con sesión y su estado vigente, del más nuevo al más viejo.
// Con `estado` solo trae los de ese estado, por ejemplo en_transito o finalizado.
export function listarMisPedidos({ estado, signal } = {}) {
    return pedir('/api/pedidos', { parametros: { estado }, signal })
}

// El cliente avisa que le llegó un pedido que iba en camino y queda entregado. Responde el pedido como quedó.
// Si el pedido está en otro estado el servidor responde 409.
export function confirmarRecibido(numCarrito) {
    return pedir(`/api/pedidos/${encodeURIComponent(numCarrito)}/recibido`, { metodo: 'POST' })
}

// Un pedido del cliente con sus líneas y pagos. Si no es suyo el servidor responde 404.
export function obtenerMiPedido(numCarrito, { signal } = {}) {
    return pedir(`/api/pedidos/${encodeURIComponent(numCarrito)}`, { signal })
}

// Un pedido se identifica por el correo del cliente y su número: el número solo no es único
const rutaDelPedido = (correo, numCarrito) =>
    `/api/pedidos/admin/${encodeURIComponent(correo)}/${encodeURIComponent(numCarrito)}`

// Pedidos del panel; responde { datos, meta } con el total para paginar.
// `pago` filtra por el estado de sus pagos: con «pendiente» salen los que tienen un pago por confirmar
export function listarPedidosAdmin({ q, estado, canal, pago, limite, pagina } = {}, { signal } = {}) {
    return pedir('/api/pedidos/admin', { parametros: { q, estado, canal, pago, limite, pagina }, signal, conMeta: true })
}

export function obtenerPedidoAdmin(correo, numCarrito, { signal } = {}) {
    return pedir(rutaDelPedido(correo, numCarrito), { signal })
}

// Responde el pedido como quedó. Si el estado ya no permite ese cambio, el servidor lo rechaza.
export function cambiarEstadoPedido(correo, numCarrito, estado) {
    return pedir(`${rutaDelPedido(correo, numCarrito)}/estado`, { metodo: 'POST', cuerpo: { estado } })
}

// HU-32: un pago pendiente se confirma (también «Pago recibido») o se rechaza con un motivo que ve el cliente.
// Los dos responden el pedido como quedó; si con esto ya no falta nada por cobrar, trae la factura.
// Si el pago ya se revisó o el pedido está cancelado, el servidor responde 409 con el motivo.
const rutaDelPago = (correo, numCarrito, numReferencia) =>
    `${rutaDelPedido(correo, numCarrito)}/pagos/${encodeURIComponent(numReferencia)}`

export function confirmarPago(correo, numCarrito, numReferencia) {
    return pedir(`${rutaDelPago(correo, numCarrito, numReferencia)}/confirmacion`, { metodo: 'POST' })
}

export function rechazarPago(correo, numCarrito, numReferencia, motivo) {
    return pedir(`${rutaDelPago(correo, numCarrito, numReferencia)}/rechazo`, { metodo: 'POST', cuerpo: { motivo } })
}

// Registra una venta del local o de otro canal, todo junto o nada, y responde el pedido como quedó.
// Si ya no alcanzan las existencias el servidor responde 409 con el código SIN_EXISTENCIAS.
export function registrarVenta(venta) {
    return pedir('/api/pedidos/admin', { metodo: 'POST', cuerpo: venta })
}

// Edición de las líneas. Con { vistaPrevia: true } no se guarda nada y el servidor solo responde los
// montos del cambio: total actual y nuevo, pagado, crédito del cambio, crédito otorgado y por cobrar.
// Al guardar responde { pedido, montos }: el pedido completo como quedó y esos mismos montos.
// Si el estado ya no lo permite o no alcanzan las existencias, el servidor responde 409 con el motivo.
const rutaDeLinea = (correo, numCarrito, sku) =>
    `${rutaDelPedido(correo, numCarrito)}/lineas/${encodeURIComponent(sku)}`

async function editarLinea(ruta, { metodo, cuerpo, vistaPrevia = false, signal }) {
    if (vistaPrevia) return pedir(ruta, { metodo, cuerpo, parametros: { vistaPrevia: true }, signal })
    const { datos, meta } = await pedir(ruta, { metodo, cuerpo, conMeta: true })
    return { pedido: datos, montos: meta?.cambio ?? null }
}

export function cambiarCantidadDeLinea(correo, numCarrito, sku, cantidad, { vistaPrevia, signal } = {}) {
    return editarLinea(rutaDeLinea(correo, numCarrito, sku), { metodo: 'PATCH', cuerpo: { cantidad }, vistaPrevia, signal })
}

export function quitarLineaDelPedido(correo, numCarrito, sku, { vistaPrevia, signal } = {}) {
    return editarLinea(rutaDeLinea(correo, numCarrito, sku), { metodo: 'DELETE', vistaPrevia, signal })
}

// La línea nueva entra con el precio de hoy
export function agregarLineaAlPedido(correo, numCarrito, { sku, cantidad }, { vistaPrevia, signal } = {}) {
    return editarLinea(`${rutaDelPedido(correo, numCarrito)}/lineas`, { metodo: 'POST', cuerpo: { sku, cantidad }, vistaPrevia, signal })
}

// Solo por un producto de igual o menor precio; la línea conserva el precio pagado y la cantidad
export function reemplazarLineaDelPedido(correo, numCarrito, sku, skuNuevo, { vistaPrevia, signal } = {}) {
    return editarLinea(`${rutaDeLinea(correo, numCarrito, sku)}/reemplazo`, { metodo: 'POST', cuerpo: { skuNuevo }, vistaPrevia, signal })
}

// Lo que la bitácora guarda de este pedido, de lo más nuevo a lo más viejo; responde { datos, meta }
export function listarCambiosDelPedido(correo, numCarrito, { signal } = {}) {
    return pedir('/api/admin/bitacora', {
        parametros: { entidad: 'pedido', entidadId: `${correo}/${numCarrito}`, limite: 100 },
        signal,
        conMeta: true,
    })
}
