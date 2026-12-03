import assert from 'node:assert/strict'
import test from 'node:test'
import {
    FILTROS_DE_PAGO, accionesDelPago, avisoDeFacturaPendiente, avisoSinFactura, mensajeAlConfirmar, nombreDelEstadoDePago,
} from './pagos.js'

const pago = (metodoPago, estadoPago, extra = {}) => ({ numReferencia: 'R-1', monto: 50, metodoPago, estadoPago, ...extra })

test('estado del pago: un pendiente de contra entrega no se ha pagado; los demás falta confirmarlos', () => {
    assert.equal(nombreDelEstadoDePago('pendiente', 'sinpe_movil'), 'Pago por confirmar')
    assert.equal(nombreDelEstadoDePago('pendiente', 'efectivo'), 'Pago por confirmar')
    assert.equal(nombreDelEstadoDePago('pendiente', 'contra_entrega'), 'Pago contra entrega')
    // Sin el medio, un pendiente se lee como por confirmar
    assert.equal(nombreDelEstadoDePago('pendiente'), 'Pago por confirmar')
    assert.equal(nombreDelEstadoDePago('aprobado', 'sinpe_movil'), 'Pagado')
    assert.equal(nombreDelEstadoDePago('rechazado', 'sinpe_movil'), 'Pago rechazado')
    assert.equal(nombreDelEstadoDePago(null), 'Sin pago')
})

test('filtro de pago: los tres estados que acepta el servidor en ?pago', () => {
    assert.deepEqual(Object.keys(FILTROS_DE_PAGO), ['pendiente', 'aprobado', 'rechazado'])
    assert.equal(FILTROS_DE_PAGO.pendiente, 'Pago por confirmar')
})

test('acciones: SINPE se confirma, el dinero en mano se marca recibido y los dos se pueden rechazar', () => {
    const etiquetas = (unPago, estado = 'colocado') => accionesDelPago(unPago, estado).map(({ etiqueta }) => etiqueta)

    assert.deepEqual(etiquetas(pago('sinpe_movil', 'pendiente')), ['Confirmar pago', 'Rechazar pago'])
    assert.deepEqual(etiquetas(pago('efectivo', 'pendiente')), ['Pago recibido', 'Rechazar pago'])
    assert.deepEqual(etiquetas(pago('contra_entrega', 'pendiente'), 'en_transito'), ['Pago recibido', 'Rechazar pago'])
})

test('acciones: un pago ya revisado no tiene botones y un pedido cancelado ya no confirma', () => {
    assert.deepEqual(accionesDelPago(pago('sinpe_movil', 'aprobado'), 'colocado'), [])
    assert.deepEqual(accionesDelPago(pago('sinpe_movil', 'rechazado'), 'colocado'), [])
    assert.deepEqual(accionesDelPago(pago('tarjeta', 'aprobado'), 'colocado'), [])
    assert.deepEqual(accionesDelPago(undefined, 'colocado'), [])
    assert.deepEqual(accionesDelPago(pago('sinpe_movil', 'pendiente'), 'cancelado').map(({ accion }) => accion), ['rechazar'])
})

test('confirmar: con SINPE se pide revisar el comprobante; con efectivo, haber recibido el dinero', () => {
    assert.match(mensajeAlConfirmar(pago('sinpe_movil', 'pendiente', { numComprobante: '12345678' })), /comprobante 12345678 ya aparece/)
    assert.match(mensajeAlConfirmar(pago('efectivo', 'pendiente')), /^Confirme solo si ya recibió el dinero\./)
    assert.match(mensajeAlConfirmar(pago('efectivo', 'pendiente')), /se emite la factura/)
})

test('factura: el cliente sabe por qué todavía no la tiene', () => {
    assert.equal(avisoDeFacturaPendiente('sinpe_movil'), 'La factura se emite cuando la tienda confirme tu SINPE Móvil.')
    assert.equal(avisoDeFacturaPendiente('contra_entrega'), 'La factura se emite cuando pagues el pedido.')
    assert.equal(avisoDeFacturaPendiente('efectivo'), 'La factura se emite cuando la tienda confirme tu pago.')

    assert.equal(avisoSinFactura([pago('sinpe_movil', 'pendiente')]), avisoDeFacturaPendiente('sinpe_movil'))
    assert.match(avisoSinFactura([pago('sinpe_movil', 'rechazado')]), /rechazado/)
    // Rechazado pero después pagó con otro medio: ya no se le dice que se rechazó
    assert.equal(avisoSinFactura([pago('tarjeta', 'aprobado'), pago('sinpe_movil', 'rechazado')]), 'Este pedido no tiene factura.')
    assert.equal(avisoSinFactura([]), 'Este pedido no tiene factura.')
})
