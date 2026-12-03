import { listarCambiosDelPedido, listarPedidosAdmin, obtenerPedidoAdmin } from '../api/pedidos.js'
import { useRecursoRemoto } from './useRecursoRemoto.js'

// Pedidos del panel; `datos` llega tal cual del servidor: { datos, meta }.
export function usePedidosAdmin({ q, estado, canal, pago, limite, pagina } = {}) {
    const consulta = { q, estado, canal, pago, limite, pagina }

    return useRecursoRemoto(
        (signal) => listarPedidosAdmin(consulta, { signal }),
        Object.values(consulta),
    )
}

// Un pedido completo, con los estados a los que puede pasar
export function usePedidoAdmin(correo, numCarrito) {
    return useRecursoRemoto(
        (signal) => obtenerPedidoAdmin(correo, numCarrito, { signal }),
        [correo, numCarrito],
    )
}

// Historial de cambios del pedido; `datos` trae { datos, meta }
export function useCambiosDelPedido(correo, numCarrito) {
    return useRecursoRemoto(
        (signal) => listarCambiosDelPedido(correo, numCarrito, { signal }),
        [correo, numCarrito],
    )
}

// Vista previa de un cambio a las líneas (HU-31): el servidor lo hace, lo deshace y responde los montos.
// `pedirMontos(signal)` llama a la ruta con { vistaPrevia: true }, o devuelve null si todavía no hay cambio
// (p. ej. no se ha elegido producto). Se vuelve a pedir cuando cambian las dependencias.
export function useMontosDelCambio(pedirMontos, dependencias) {
    return useRecursoRemoto(pedirMontos, dependencias)
}
