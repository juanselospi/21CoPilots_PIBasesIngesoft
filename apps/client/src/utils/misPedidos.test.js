import assert from 'node:assert/strict'
import test from 'node:test'
import { FILTROS_DE_MIS_PEDIDOS, leerFiltro, lineaDeTiempo, textoSinPedidos } from './misPedidos.js'

test('los filtros son todos, en transito y entregados, en ese orden', () => {
    assert.deepEqual(FILTROS_DE_MIS_PEDIDOS.map(({ valor }) => valor), ['', 'en_transito', 'finalizado'])
})

test('un filtro que no existe o que no viene se toma como todos', () => {
    assert.equal(leerFiltro('en_transito'), 'en_transito')
    assert.equal(leerFiltro('finalizado'), 'finalizado')
    assert.equal(leerFiltro('cancelado'), '')
    assert.equal(leerFiltro(null), '')
})

test('sin pedidos el mensaje depende del filtro', () => {
    assert.equal(textoSinPedidos(''), 'Todavía no tienes pedidos.')
    assert.equal(textoSinPedidos('en_transito'), 'No tienes pedidos en camino.')
    assert.equal(textoSinPedidos('finalizado'), 'Todavía no tienes pedidos entregados.')
})

test('la linea de tiempo va del primer estado al ultimo y finalizado se lee entregado', () => {
    const historial = [
        { estado: 'en_transito', fecha: '2026-11-04T10:00:00.000Z' },
        { estado: 'colocado', fecha: '2026-11-02T10:00:00.000Z' },
        { estado: 'finalizado', fecha: '2026-11-05T10:00:00.000Z' },
    ]

    assert.deepEqual(lineaDeTiempo(historial), [
        { estado: 'colocado', nombre: 'Colocado', fecha: '2026-11-02T10:00:00.000Z' },
        { estado: 'en_transito', nombre: 'En tránsito', fecha: '2026-11-04T10:00:00.000Z' },
        { estado: 'finalizado', nombre: 'Entregado', fecha: '2026-11-05T10:00:00.000Z' },
    ])
})

test('sin historial la linea de tiempo queda vacia', () => {
    assert.deepEqual(lineaDeTiempo(), [])
    assert.deepEqual(lineaDeTiempo([]), [])
})
