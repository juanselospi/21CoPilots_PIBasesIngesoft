// Filtros y textos de Mis pedidos del cliente

import { ESTADOS } from './pedidosAdmin.js'

// El valor va tal cual en ?estado de la API, vacio es Todos
export const FILTROS_DE_MIS_PEDIDOS = [
    { valor: '', nombre: 'Todos' },
    { valor: 'en_transito', nombre: 'En tránsito' },
    { valor: 'finalizado', nombre: 'Entregados' },
]

// Si en la URL viene algo que no es un filtro se toma como Todos
export function leerFiltro(valor) {
    return FILTROS_DE_MIS_PEDIDOS.some((filtro) => filtro.valor === valor) ? valor : ''
}

export function textoSinPedidos(filtro) {
    if (filtro === 'en_transito') return 'No tienes pedidos en camino.'
    if (filtro === 'finalizado') return 'Todavía no tienes pedidos entregados.'
    return 'Todavía no tienes pedidos.'
}

// Los estados por los que paso el pedido, del primero al ultimo, con el nombre que se ve en pantalla
export function lineaDeTiempo(historial = []) {
    return [...historial]
        .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
        .map(({ estado, fecha }) => ({ estado, nombre: ESTADOS[estado] ?? estado, fecha }))
}
