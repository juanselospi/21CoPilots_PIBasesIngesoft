// Estados de un pago y lo que se puede hacer con uno pendiente (HU-32).
//
// SINPE Móvil, efectivo y contra entrega quedan pendientes hasta que alguien de la tienda los revisa:
// el comprobante de SINPE aparece en la cuenta o se recibe el dinero. La tarjeta y el datáfono se
// aprueban al cobrar.

export const PENDIENTE = 'pendiente'
export const APROBADO = 'aprobado'
export const RECHAZADO = 'rechazado'

const SINPE = 'sinpe_movil'
const CONTRA_ENTREGA = 'contra_entrega'

// El motivo del rechazo lo ve el cliente; el servidor acepta hasta 300 caracteres
export const LARGO_MAXIMO_DEL_MOTIVO = 300

// Para el filtro del listado del panel; el valor va tal cual en ?pago de la API
export const FILTROS_DE_PAGO = {
    [PENDIENTE]: 'Pago por confirmar',
    [APROBADO]: 'Pagado',
    [RECHAZADO]: 'Pago rechazado',
}

/**
 * Cómo se lee el estado de un pago. Uno pendiente de contra entrega todavía no se ha pagado: el
 * cliente paga al recibir; los demás pendientes ya se pagaron y falta que la tienda lo confirme.
 * @param metodoPago el del mismo pago; sin él, un pendiente se lee como por confirmar
 */
export function nombreDelEstadoDePago(estadoPago, metodoPago) {
    if (estadoPago === APROBADO) return 'Pagado'
    if (estadoPago === RECHAZADO) return 'Pago rechazado'
    if (estadoPago === PENDIENTE) return metodoPago === CONTRA_ENTREGA ? 'Pago contra entrega' : 'Pago por confirmar'
    return 'Sin pago'
}

/**
 * Los botones de un pago en el detalle del pedido del panel. Solo un pago pendiente se revisa, una
 * sola vez. «Confirmar pago» es para SINPE (se revisa el comprobante) y «Pago recibido» para el
 * dinero que se recibe en mano. Un pedido cancelado ya no confirma pagos, pero sí se pueden rechazar.
 * @returns [{ accion: 'confirmar' | 'rechazar', etiqueta }]
 */
export function accionesDelPago(pago, estadoDelPedido) {
    if (pago?.estadoPago !== PENDIENTE) return []
    const rechazar = { accion: 'rechazar', etiqueta: 'Rechazar pago' }
    if (estadoDelPedido === 'cancelado') return [rechazar]
    return [{ accion: 'confirmar', etiqueta: pago.metodoPago === SINPE ? 'Confirmar pago' : 'Pago recibido' }, rechazar]
}

// Lo que pasa al confirmar, para el diálogo: la factura sale cuando ya no queda nada por cobrar
export function mensajeAlConfirmar({ metodoPago, numComprobante }) {
    const antes = metodoPago === SINPE
        ? `Confirme solo si el comprobante ${numComprobante} ya aparece en la cuenta del negocio por este monto.`
        : 'Confirme solo si ya recibió el dinero.'
    return `${antes} Si el pedido ya no tiene nada por cobrar, se emite la factura. Esto no se puede deshacer.`
}

// Por qué el cliente todavía no tiene factura, según el medio del pago pendiente
export function avisoDeFacturaPendiente(metodoPago) {
    if (metodoPago === CONTRA_ENTREGA) return 'La factura se emite cuando pagues el pedido.'
    if (metodoPago === SINPE) return 'La factura se emite cuando la tienda confirme tu SINPE Móvil.'
    return 'La factura se emite cuando la tienda confirme tu pago.'
}

// Lo que se le explica al cliente en un pedido que no tiene factura
export function avisoSinFactura(pagos = []) {
    const pendiente = pagos.find(({ estadoPago }) => estadoPago === PENDIENTE)
    if (pendiente) return avisoDeFacturaPendiente(pendiente.metodoPago)
    const rechazado = pagos.some(({ estadoPago }) => estadoPago === RECHAZADO)
    if (rechazado && !pagos.some(({ estadoPago }) => estadoPago === APROBADO)) {
        return 'Tu pago fue rechazado. Escríbenos para resolverlo.'
    }
    return 'Este pedido no tiene factura.'
}
