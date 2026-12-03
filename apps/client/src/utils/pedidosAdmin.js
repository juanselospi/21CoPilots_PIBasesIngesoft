// Reglas y textos de la pantalla «Pedidos» del panel.

import { priceFormat } from '../components/product-card/productFormat.js'
import { FILTROS_DE_PAGO } from './pagos.js'

// «Finalizado» es como el servidor guarda el pedido entregado; en pantalla siempre se lee «Entregado»
export const ESTADOS = {
    colocado: 'Colocado',
    procesado: 'Procesado',
    en_transito: 'En tránsito',
    finalizado: 'Entregado',
    cancelado: 'Cancelado',
    en_disputa: 'En disputa',
}

export const CANALES = {
    web: 'Tienda en línea',
    whatsapp: 'WhatsApp',
    facebook: 'Facebook',
    telefono: 'Teléfono',
    presencial: 'Presencial',
}

export const MODALIDADES = {
    mensajero: 'Mensajero',
    uber_flash: 'Uber Flash',
    correos_cr: 'Correos de Costa Rica',
    entrega_personal: 'Entrega personal',
}

const ETIQUETAS_DE_ACCION = {
    procesado: 'Marcar procesado',
    en_transito: 'Marcar en tránsito',
    finalizado: 'Marcar entregado',
    en_disputa: 'Poner en disputa',
    cancelado: 'Cancelar',
}

// Los botones salen de los estados que el servidor permite, nunca de una lista propia.
// Una disputa se resuelve volviendo al estado anterior, que el servidor manda como siguiente.
export function accionesDelPedido(estado, estadosSiguientes = []) {
    return estadosSiguientes.map((siguiente) => ({
        estado: siguiente,
        etiqueta: siguiente !== 'cancelado' && estado === 'en_disputa'
            ? 'Resolver disputa'
            : ETIQUETAS_DE_ACCION[siguiente] ?? ESTADOS[siguiente] ?? siguiente,
    }))
}

const MOTIVOS_SIN_EDICION = {
    en_transito: 'El pedido ya salió a entrega: sus productos ya no se pueden cambiar.',
    finalizado: 'El pedido ya se entregó: sus productos ya no se pueden cambiar.',
    cancelado: 'El pedido está cancelado: sus productos ya no se pueden cambiar.',
}

// Si se puede editar lo dice el servidor (lineasEditables); esto solo le pone palabras
export const motivoSinEdicion = (estado) =>
    MOTIVOS_SIN_EDICION[estado] ?? 'El estado de este pedido no permite cambiar sus productos.'

const redondear = (monto) => Math.round((monto + Number.EPSILON) * 100) / 100

// Lo que se pagó por unidad, con impuesto; es la misma cuenta con la que el servidor revisa un reemplazo
export const precioPagado = ({ precioUnitario, tasaImpuesto }) => redondear(precioUnitario * (1 + tasaImpuesto / 100))

// El precio del producto con esa misma cuenta: el precio final del catálogo puede diferir por un centavo
export function precioParaComparar({ desglosePrecio, tasaImpuesto }) {
    const precioUnitario = desglosePrecio.find(({ paso }) => paso === 'margen')?.monto ?? 0
    return precioPagado({ precioUnitario, tasaImpuesto })
}

// Lo que el buscador del pedido deja elegir: sin lo que ya está en el pedido, sin lo que no se puede
// vender y, en un reemplazo, sin lo que cueste más que lo pagado.
export function productosElegibles(productos, lineas, precioMaximo = null) {
    const enElPedido = new Set(lineas.map(({ sku }) => sku))
    return productos.filter((producto) =>
        !enElPedido.has(producto.sku)
        && producto.disponibilidad !== 'no_disponible'
        && (precioMaximo === null || precioParaComparar(producto) <= precioMaximo))
}

// El tope para pedirle al servidor: un centavo de más, y lo exacto lo decide productosElegibles
export const topeDeBusqueda = (precioMaximo) => (precioMaximo + 0.01).toFixed(2)

export const estaPagado = (pedido) => pedido.pagos.some(({ estadoPago }) => estadoPago === 'aprobado')

// Lo que el detalle muestra siempre debajo del total (HU-31). Es la misma cuenta que hace el servidor
// en la vista previa: lo pagado que no se devolvió como crédito ya cubre parte del valor del pedido y el
// resto falta cobrarlo. Un pedido cancelado ya no se cobra.
export function saldoDelPedido({ estado, lineas, costoEntrega, pagos, creditoOtorgado = 0 }) {
    const pagado = redondear(pagos
        .filter(({ estadoPago }) => estadoPago === 'aprobado')
        .reduce((suma, { monto }) => suma + Number(monto), 0))
    const falta = estado === 'cancelado'
        ? 0
        : Math.max(0, redondear(valorDelPedido(lineas, costoEntrega) - (pagado - creditoOtorgado)))
    const porCobrar = pagado > 0 && falta <= toleranciaDeRedondeo(lineas) ? 0 : falta
    return { pagado, creditoOtorgado, porCobrar }
}

// El checkout cobra el precio final del catálogo y aquí se recalcula con el precio sin impuesto y la
// tasa: con algunos productos difieren por un centavo por unidad. Hasta esa diferencia no es dinero
// que el cliente deba; un producto agregado de verdad cuesta mucho más. Se quita cuando la línea
// guarde el precio cobrado (SCRUM-230).
const toleranciaDeRedondeo = (lineas) => redondear(lineas.reduce((suma, { cantidad }) => suma + cantidad, 0) * 0.01)

// Lo que falta cobrar de un pedido que ya se pagó, porque después se le agregaron productos o unidades.
// Un pedido sin ningún pago aprobado no cuenta: ahí todo el total queda por cobrar y es lo normal
// (contra entrega, SINPE por confirmar).
export function diferenciaPorCobrar(pedido) {
    const { pagado, porCobrar } = saldoDelPedido(pedido)
    return pagado > 0 ? porCobrar : 0
}

// Los estados con los que el pedido sigue hacia la entrega; ahí conviene avisar si falta cobrar algo
const ESTADOS_DE_DESPACHO = new Set(['procesado', 'en_transito', 'finalizado'])

// Si al pasar a `estado` hay que advertir que falta cobrar una diferencia, el monto; si no, 0.
// Solo avisa: el sistema todavía no registra el cobro de una diferencia, así que no puede bloquear.
export const diferenciaAlAvanzar = (pedido, estado) => (ESTADOS_DE_DESPACHO.has(estado) ? diferenciaPorCobrar(pedido) : 0)

// Lo que vale el pedido como se cobra: el precio con impuesto de cada unidad por la cantidad, más el envío.
// Puede diferir por un centavo del «Total», que calcula el impuesto sobre el subtotal; el servidor usa
// esta cuenta para los créditos, así que con ella los montos del detalle y de los diálogos coinciden.
const valorDelPedido = (lineas, costoEntrega) =>
    redondear(lineas.reduce((suma, linea) => suma + redondear(precioPagado(linea) * linea.cantidad), 0) + costoEntrega)

// Los montos de la vista previa de un cambio, en el orden en que se leen en el diálogo (HU-31).
// Si no se ha pagado nada, solo importan los totales: no se habla de pagado, crédito ni por cobrar.
export function filasDeMontos({ pagado, totalActual, totalNuevo, credito, porCobrar }) {
    const totales = [
        { etiqueta: 'Total actual', monto: totalActual },
        { etiqueta: 'Total nuevo', monto: totalNuevo, destacado: true },
    ]
    if (!(pagado > 0)) return totales
    return [
        { etiqueta: 'Pagado', monto: pagado },
        ...totales,
        { etiqueta: 'Crédito a favor del cliente', monto: credito, destacado: true },
        { etiqueta: 'Por cobrar', monto: porCobrar, destacado: true },
    ]
}

// «El total pasó de $50.00 a $30.00: pagado $50.00, crédito a favor del cliente $20.00 y por cobrar $0.00.»
export function resumenDeMontos(montos) {
    const { totalActual, totalNuevo } = montos
    const total = totalActual === totalNuevo
        ? `El total sigue en ${priceFormat.format(totalNuevo)}`
        : `El total pasó de ${priceFormat.format(totalActual)} a ${priceFormat.format(totalNuevo)}`
    const partes = filasDeMontos(montos)
        .filter(({ etiqueta }) => !etiqueta.startsWith('Total'))
        .map(({ etiqueta, monto }) => `${etiqueta.toLowerCase()} ${priceFormat.format(monto)}`)
    return partes.length > 0 ? `${total}: ${enumerar(partes)}.` : `${total}.`
}

const enumerar = (partes) => (partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0])

// «2 × Halcón, 1 × Set de cartas y 3 más»
export function resumenDeProductos(productos, visibles = 2) {
    const texto = productos.slice(0, visibles).map(({ nombre, cantidad }) => `${cantidad} × ${nombre}`).join(', ')
    const resto = productos.length - visibles
    return resto > 0 ? `${texto} y ${resto} más` : texto
}

const nombreDelEstado = (estado) => ESTADOS[estado] ?? estado

function describirEdicion(anterior, nuevo) {
    if (anterior?.sku && nuevo?.sku) {
        return anterior.sku === nuevo.sku
            ? `${nuevo.sku}: cantidad de ${anterior.cantidad} a ${nuevo.cantidad}`
            : `${anterior.sku} reemplazado por ${nuevo.sku}`
    }
    if (nuevo?.sku) return `Se agregó ${nuevo.sku} (cantidad ${nuevo.cantidad})`
    if (anterior?.sku) return `Se quitó ${anterior.sku} (cantidad ${anterior.cantidad})`
    return 'Se modificó el pedido'
}

// Cada registro de la bitácora del pedido, en palabras
export function describirCambio({ evento, valorAnterior, valorNuevo }) {
    switch (evento) {
        case 'pedido_confirmado':
            return 'El cliente confirmó el pedido'
        case 'pedido_creado_manual':
            return `Pedido registrado a mano, canal ${CANALES[valorNuevo?.canal] ?? valorNuevo?.canal}`
        case 'estado_pedido_cambiado':
            return `Estado: de ${nombreDelEstado(valorAnterior?.estado)} a ${nombreDelEstado(valorNuevo?.estado)}`
        case 'pedido_cancelado': {
            const unidades = (valorNuevo?.unidadesRepuestas ?? []).reduce((suma, { cantidad }) => suma + cantidad, 0)
            return `Pedido cancelado: ${unidades} ${unidades === 1 ? 'unidad vuelve' : 'unidades vuelven'} al inventario${conCredito(valorNuevo)}`
        }
        case 'pedido_modificado':
            return `${describirEdicion(valorAnterior, valorNuevo)}${conCredito(valorNuevo)}`
        default:
            return evento
    }
}

function conCredito(valor) {
    return valor?.creditoOtorgado > 0 ? `; crédito a favor de ${priceFormat.format(valor.creditoOtorgado)}` : ''
}

// Los filtros viven en la URL: así la flecha del detalle vuelve a la misma lista.
// Lo que no se reconoce se ignora, para que un enlace viejo no termine en un error.
export function leerConsulta(parametros) {
    const opcion = (nombre, permitidas) => (Object.hasOwn(permitidas, parametros.get(nombre) ?? '') ? parametros.get(nombre) : '')
    const pagina = Number(parametros.get('pagina'))
    return {
        q: parametros.get('q')?.trim() ?? '',
        estado: opcion('estado', ESTADOS),
        canal: opcion('canal', CANALES),
        pago: opcion('pago', FILTROS_DE_PAGO),
        pagina: Number.isSafeInteger(pagina) && pagina > 0 ? pagina : 0,
    }
}

// Otra búsqueda u otro filtro empiezan en la primera página
export function conCambios(parametros, cambios) {
    const siguiente = new URLSearchParams(parametros)
    if (!Object.hasOwn(cambios, 'pagina')) siguiente.delete('pagina')
    for (const [nombre, valor] of Object.entries(cambios)) {
        if (valor) siguiente.set(nombre, valor)
        else siguiente.delete(nombre)
    }
    return siguiente
}

// El buscador entiende el nombre o el correo del cliente (texto con letras o @), igual que
// el servidor; lo demás no coincide con ningún pedido.
// Devuelve qué decirle al usuario cuando lo escrito no sirve, o null si sirve.
export function problemaDeBusqueda(q) {
    if (!q || /[\p{L}@]/u.test(q)) return null
    return `«${q}» no es un nombre ni un correo`
}
