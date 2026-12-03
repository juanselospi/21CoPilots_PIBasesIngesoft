import assert from 'node:assert/strict'
import test from 'node:test'
import {
    accionesDelPedido, conCambios, describirCambio, diferenciaAlAvanzar, diferenciaPorCobrar, estaPagado, filasDeMontos, leerConsulta, motivoSinEdicion,
    precioPagado, problemaDeBusqueda, precioParaComparar, productosElegibles, resumenDeMontos, resumenDeProductos,
    saldoDelPedido, topeDeBusqueda,
} from './pedidosAdmin.js'
import { priceFormat } from '../components/product-card/productFormat.js'

const producto = (sku, margen, extra = {}) => ({
    sku,
    disponibilidad: 'en_existencia',
    tasaImpuesto: 13,
    desglosePrecio: [{ paso: 'costo', monto: 1 }, { paso: 'margen', monto: margen }, { paso: 'impuesto', monto: 999 }],
    ...extra,
})

test('el precio pagado lleva impuesto y se redondea a centavos', () => {
    assert.equal(precioPagado({ precioUnitario: 100, tasaImpuesto: 13 }), 113)
    assert.equal(precioPagado({ precioUnitario: 71.98, tasaImpuesto: 13 }), 81.34)
    assert.equal(precioPagado({ precioUnitario: 100, tasaImpuesto: 0 }), 100)
})

test('un producto se compara con la misma cuenta que lo pagado, no con el último paso del desglose', () => {
    assert.equal(precioParaComparar(producto('A', 100)), 113)
})

test('el buscador deja fuera lo que ya está en el pedido y lo que no se puede vender', () => {
    const productos = [producto('A', 10), producto('B', 10), producto('C', 10, { disponibilidad: 'no_disponible' }),
        producto('D', 10, { disponibilidad: 'por_contrapedido' })]
    assert.deepEqual(productosElegibles(productos, [{ sku: 'A' }]).map(({ sku }) => sku), ['B', 'D'])
})

test('un reemplazo admite igual o menor precio, nunca mayor', () => {
    const productos = [producto('IGUAL', 100), producto('MENOR', 50), producto('MAYOR', 100.01)]
    assert.deepEqual(productosElegibles(productos, [], 113).map(({ sku }) => sku), ['IGUAL', 'MENOR'])
})

test('el tope de la búsqueda da un centavo de margen y lo exacto se revisa después', () => {
    assert.equal(topeDeBusqueda(113), '113.01')
    assert.equal(topeDeBusqueda(81.34), '81.35')
})

test('cada estado sin edición dice su motivo', () => {
    assert.match(motivoSinEdicion('en_transito'), /salió a entrega/)
    assert.match(motivoSinEdicion('finalizado'), /se entregó/)
    assert.match(motivoSinEdicion('cancelado'), /cancelado/)
    assert.match(motivoSinEdicion('otro'), /no permite/)
})

const pago = (monto, estadoPago = 'aprobado') => ({ monto, estadoPago })
// Una línea sin impuesto, para que el valor del pedido sea fácil de leer
const lineas = (valor) => [{ precioUnitario: valor, tasaImpuesto: 0, cantidad: 1 }]
const pedido = ({ valor, ...extra }) => ({ estado: 'colocado', lineas: lineas(valor), costoEntrega: 0, creditoOtorgado: 0, ...extra })

test('el saldo del pedido cuenta solo los pagos aprobados', () => {
    const conPagos = pedido({ valor: 80, pagos: [pago(50), pago(30, 'rechazado'), pago(20, 'pendiente')] })
    assert.deepEqual(saldoDelPedido(conPagos), { pagado: 50, creditoOtorgado: 0, porCobrar: 30 })
})

test('lo devuelto como crédito ya no cubre el valor del pedido', () => {
    // Pagó 100, se quitó algo por 40 (crédito 40) y se agregó algo por 25 que no se cobró
    const editado = pedido({ valor: 85, estado: 'procesado', pagos: [pago(100)], creditoOtorgado: 40 })
    assert.deepEqual(saldoDelPedido(editado), { pagado: 100, creditoOtorgado: 40, porCobrar: 25 })
})

test('un pedido pagado de más o cancelado no tiene nada por cobrar', () => {
    assert.equal(saldoDelPedido(pedido({ valor: 60, pagos: [pago(100)] })).porCobrar, 0)
    assert.equal(saldoDelPedido(pedido({ valor: 60, estado: 'cancelado', pagos: [] })).porCobrar, 0)
    assert.deepEqual(
        saldoDelPedido({ estado: 'colocado', lineas: lineas(60), costoEntrega: 0, pagos: [] }),
        { pagado: 0, creditoOtorgado: 0, porCobrar: 60 },
    )
})

test('el valor del pedido es el precio con impuesto por unidad, como lo cobra el servidor', () => {
    // 3 × 70.79 con 13 %: 79.99 por unidad, 239.97 en total; el impuesto sobre el subtotal daría 239.98
    const conImpuesto = { estado: 'colocado', lineas: [{ precioUnitario: 70.79, tasaImpuesto: 13, cantidad: 3 }], costoEntrega: 4, pagos: [] }
    assert.equal(saldoDelPedido(conImpuesto).porCobrar, 243.97)
    assert.deepEqual(saldoDelPedido({ ...conImpuesto, pagos: [pago(0.1), pago(0.2)] }).pagado, 0.3)
})

test('un centavo por unidad de redondeo no queda por cobrar en un pedido pagado', () => {
    // El checkout cobró 65.07 (precio final del catálogo) y aquí 57.59 con 13 % da 65.08
    const unaUnidad = { estado: 'colocado', lineas: [{ precioUnitario: 57.59, tasaImpuesto: 13, cantidad: 1 }], costoEntrega: 0, pagos: [pago(65.07)] }
    assert.equal(saldoDelPedido(unaUnidad).porCobrar, 0)
    assert.equal(diferenciaPorCobrar(unaUnidad), 0)
    // Con 3 unidades se aceptan hasta 3 centavos, pero no 4
    const tres = { ...unaUnidad, lineas: [{ precioUnitario: 57.59, tasaImpuesto: 13, cantidad: 3 }] }
    assert.equal(saldoDelPedido({ ...tres, pagos: [pago(195.21)] }).porCobrar, 0)
    assert.equal(saldoDelPedido({ ...tres, pagos: [pago(195.20)] }).porCobrar, 0.04)
    // Sin nada pagado no hay tolerancia: todo el total queda por cobrar
    assert.equal(saldoDelPedido({ ...unaUnidad, pagos: [] }).porCobrar, 65.08)
})

test('la diferencia por cobrar solo cuenta en un pedido que ya tiene algo pagado', () => {
    // Pagó 100 y después se agregaron 25 que no se cobraron
    assert.equal(diferenciaPorCobrar(pedido({ valor: 125, pagos: [pago(100)] })), 25)
    // Contra entrega o SINPE por confirmar: todo el total queda por cobrar y es lo normal
    assert.equal(diferenciaPorCobrar(pedido({ valor: 125, pagos: [] })), 0)
    assert.equal(diferenciaPorCobrar(pedido({ valor: 125, pagos: [pago(125, 'pendiente')] })), 0)
    assert.equal(diferenciaPorCobrar(pedido({ valor: 100, pagos: [pago(100)] })), 0)
})

test('al avanzar hacia la entrega se avisa la diferencia; al cancelar o disputar no', () => {
    const debe = pedido({ valor: 125, pagos: [pago(100)] })
    for (const estado of ['procesado', 'en_transito', 'finalizado']) assert.equal(diferenciaAlAvanzar(debe, estado), 25)
    for (const estado of ['cancelado', 'en_disputa']) assert.equal(diferenciaAlAvanzar(debe, estado), 0)
})

const montos = (extra) => ({ pagado: 100, totalActual: 100, totalNuevo: 60, credito: 40, creditoOtorgado: 40, porCobrar: 0, ...extra })
const etiquetasDeMontos = (valores) => filasDeMontos(valores).map(({ etiqueta }) => etiqueta)

test('con algo pagado el diálogo muestra el crédito aunque sea cero', () => {
    // HU-31: quitar una línea agregada después y no cobrada no da crédito
    const filas = filasDeMontos(montos({ totalNuevo: 100, credito: 0, porCobrar: 0 }))
    assert.deepEqual(filas.map(({ etiqueta }) => etiqueta), ['Pagado', 'Total actual', 'Total nuevo', 'Crédito a favor del cliente', 'Por cobrar'])
    assert.equal(filas.find(({ etiqueta }) => etiqueta.startsWith('Crédito')).monto, 0)
})

test('sin nada pagado el diálogo solo muestra los totales, sin hablar de crédito', () => {
    assert.deepEqual(
        etiquetasDeMontos(montos({ pagado: 0, credito: 0, creditoOtorgado: 0, porCobrar: 60 })),
        ['Total actual', 'Total nuevo'],
    )
})

test('el aviso de éxito repite los montos del cambio', () => {
    const $ = (monto) => priceFormat.format(monto)
    assert.equal(
        resumenDeMontos(montos()),
        `El total pasó de ${$(100)} a ${$(60)}: pagado ${$(100)}, crédito a favor del cliente ${$(40)} y por cobrar ${$(0)}.`,
    )
    assert.equal(
        resumenDeMontos(montos({ totalNuevo: 100, credito: 0, porCobrar: 0 })),
        `El total sigue en ${$(100)}: pagado ${$(100)}, crédito a favor del cliente ${$(0)} y por cobrar ${$(0)}.`,
    )
    assert.equal(
        resumenDeMontos(montos({ pagado: 0, totalActual: 40, totalNuevo: 55, credito: 0, porCobrar: 55 })),
        `El total pasó de ${$(40)} a ${$(55)}.`,
    )
})

test('un pedido está pagado si tiene algún pago aprobado', () => {
    assert.equal(estaPagado({ pagos: [{ estadoPago: 'rechazado' }, { estadoPago: 'aprobado' }] }), true)
    assert.equal(estaPagado({ pagos: [{ estadoPago: 'pendiente' }] }), false)
    assert.equal(estaPagado({ pagos: [] }), false)
})

const etiquetas = (estado, siguientes) => accionesDelPedido(estado, siguientes).map(({ etiqueta }) => etiqueta)

test('los botones siguen los estados que permite el servidor', () => {
    assert.deepEqual(etiquetas('colocado', ['procesado', 'cancelado', 'en_disputa']), ['Marcar procesado', 'Cancelar', 'Poner en disputa'])
    assert.deepEqual(etiquetas('procesado', ['en_transito', 'cancelado', 'en_disputa']), ['Marcar en tránsito', 'Cancelar', 'Poner en disputa'])
    assert.deepEqual(etiquetas('en_transito', ['finalizado', 'en_disputa']), ['Marcar entregado', 'Poner en disputa'])
    assert.deepEqual(etiquetas('finalizado', []), [])
})

test('una disputa se resuelve volviendo al estado anterior y solo se cancela si el servidor lo permite', () => {
    assert.deepEqual(accionesDelPedido('en_disputa', ['procesado', 'cancelado']), [
        { estado: 'procesado', etiqueta: 'Resolver disputa' },
        { estado: 'cancelado', etiqueta: 'Cancelar' },
    ])
    assert.deepEqual(etiquetas('en_disputa', ['en_transito']), ['Resolver disputa'])
})

test('el resumen muestra los primeros productos y cuenta los demás', () => {
    const productos = [
        { nombre: 'Halcón', cantidad: 2 },
        { nombre: 'Set', cantidad: 1 },
        { nombre: 'Sobre', cantidad: 5 },
    ]
    assert.equal(resumenDeProductos(productos.slice(0, 1)), '2 × Halcón')
    assert.equal(resumenDeProductos(productos.slice(0, 2)), '2 × Halcón, 1 × Set')
    assert.equal(resumenDeProductos(productos), '2 × Halcón, 1 × Set y 1 más')
})

test('la bitácora se describe en palabras y «finalizado» se lee «Entregado»', () => {
    assert.equal(
        describirCambio({ evento: 'estado_pedido_cambiado', valorAnterior: { estado: 'en_transito' }, valorNuevo: { estado: 'finalizado' } }),
        'Estado: de En tránsito a Entregado',
    )
    assert.equal(describirCambio({ evento: 'pedido_confirmado', valorAnterior: null, valorNuevo: {} }), 'El cliente confirmó el pedido')
    assert.equal(describirCambio({ evento: 'pedido_creado_manual', valorNuevo: { canal: 'whatsapp' } }), 'Pedido registrado a mano, canal WhatsApp')
    assert.equal(describirCambio({ evento: 'otro_evento' }), 'otro_evento')
})

test('la cancelación suma las unidades que volvieron al inventario', () => {
    const texto = describirCambio({
        evento: 'pedido_cancelado',
        valorNuevo: { unidadesRepuestas: [{ sku: 'A', cantidad: 2 }, { sku: 'B', cantidad: 1 }], creditoOtorgado: 0 },
    })
    assert.equal(texto, 'Pedido cancelado: 3 unidades vuelven al inventario')
})

test('las ediciones distinguen cantidad, reemplazo, agregar y quitar', () => {
    const editar = (valorAnterior, valorNuevo) => describirCambio({ evento: 'pedido_modificado', valorAnterior, valorNuevo })
    assert.equal(editar({ sku: 'A', cantidad: 1 }, { sku: 'A', cantidad: 3 }), 'A: cantidad de 1 a 3')
    assert.equal(editar({ sku: 'A', cantidad: 1 }, { sku: 'B', cantidad: 1 }), 'A reemplazado por B')
    assert.equal(editar(null, { sku: 'B', cantidad: 2 }), 'Se agregó B (cantidad 2)')
    assert.equal(editar({ sku: 'A', cantidad: 1 }, null), 'Se quitó A (cantidad 1)')
    assert.match(editar({ sku: 'A', cantidad: 1 }, { creditoOtorgado: 5 }), /^Se quitó A \(cantidad 1\); crédito a favor de /)
})

test('la consulta ignora lo que no reconoce en la URL', () => {
    const leer = (texto) => leerConsulta(new URLSearchParams(texto))
    assert.deepEqual(
        leer('q=%20ana%20&estado=colocado&canal=web&pago=pendiente&pagina=2'),
        { q: 'ana', estado: 'colocado', canal: 'web', pago: 'pendiente', pagina: 2 },
    )
    assert.deepEqual(leer('estado=perdido&canal=fax&pago=regalado&pagina=-1'), { q: '', estado: '', canal: '', pago: '', pagina: 0 })
    assert.deepEqual(leer('estado=toString&pago=toString&pagina=abc'), { q: '', estado: '', canal: '', pago: '', pagina: 0 })
})

test('cambiar un filtro vuelve a la primera página; cambiar de página conserva los filtros', () => {
    const actual = new URLSearchParams('estado=colocado&pagina=3')
    assert.equal(conCambios(actual, { canal: 'web' }).toString(), 'estado=colocado&canal=web')
    assert.equal(conCambios(actual, { estado: '' }).toString(), '')
    assert.equal(conCambios(actual, { pagina: 4 }).toString(), 'estado=colocado&pagina=4')
    assert.equal(conCambios(actual, { pagina: 0 }).toString(), 'estado=colocado')
})

test('el buscador acepta nombre o correo; números, fechas y montos tienen aviso', () => {
    for (const q of ['', 'Ana', 'josé', 'gmail.com', '@', 'ana4']) assert.equal(problemaDeBusqueda(q), null, q)
    assert.equal(problemaDeBusqueda('4'), '«4» no es un nombre ni un correo')
    for (const q of ['#4', '28/10', '28/10/2026', '10:30', '49.99']) assert.ok(problemaDeBusqueda(q), q)
})
