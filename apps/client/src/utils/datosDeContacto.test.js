import assert from 'node:assert/strict'
import test from 'node:test'
import {
    camposDelServidor, cambiosDeContacto, cantidadDeTelefonos, definicionDeContacto, valoresDeContacto,
} from './datosDeContacto.js'
import { validarCampos } from './validarCampos.js'

const SAN_PEDRO = { provincia: 'San José', canton: 'Montes de Oca', distrito: 'San Pedro', exacta: 'Del Mall 200 m norte' }
const cuenta = { direccion: SAN_PEDRO, telefonos: ['2222-0000', '8888-8888'] }

test('valores iniciales: las cuatro partes de la dirección y un campo por teléfono', () => {
    const valores = valoresDeContacto(cuenta)
    assert.equal(valores.provincia, 'San José')
    assert.equal(valores.canton, 'Montes de Oca')
    assert.equal(valores.distrito, 'San Pedro')
    assert.equal(valores.exacta, 'Del Mall 200 m norte')
    assert.equal(valores.telefono0, '2222-0000')
    assert.equal(valores.telefono1, '8888-8888')
    assert.equal(valores.telefono2, '')
    assert.equal(cantidadDeTelefonos(cuenta), 2)
    assert.equal(cantidadDeTelefonos({ telefonos: [] }), 1)
})

test('validación: cada parte de la dirección es obligatoria y cada teléfono lleva 8 dígitos', () => {
    const valores = { ...valoresDeContacto(cuenta), distrito: '  ', telefono1: '123' }
    const errores = validarCampos(valores, definicionDeContacto(2))
    assert.deepEqual(Object.keys(errores).sort(), ['distrito', 'telefono1'])
})

test('validación: una dirección anterior a las cuatro partes pide completar el resto', () => {
    const vieja = { direccion: { provincia: null, canton: null, distrito: null, exacta: 'San Pedro' }, telefonos: ['2222-0000'] }
    const errores = validarCampos(valoresDeContacto(vieja), definicionDeContacto(1))
    assert.deepEqual(Object.keys(errores).sort(), ['canton', 'distrito', 'provincia'])
})

test('validación: los teléfonos que no se ven no cuentan', () => {
    const valores = { ...valoresDeContacto(cuenta), telefono3: 'abc' }
    assert.deepEqual(validarCampos(valores, definicionDeContacto(2)), {})
})

test('cambios: solo manda lo que cambió, y la dirección completa', () => {
    const valores = valoresDeContacto(cuenta)
    assert.deepEqual(cambiosDeContacto(valores, 2, cuenta), {})

    assert.deepEqual(
        cambiosDeContacto({ ...valores, distrito: ' Sabanilla ' }, 2, cuenta),
        { direccion: { ...SAN_PEDRO, distrito: 'Sabanilla' } },
    )
    assert.deepEqual(
        cambiosDeContacto({ ...valores, telefono2: '7777 7777' }, 3, cuenta),
        { telefonos: ['2222-0000', '8888-8888', '7777 7777'] },
    )
    assert.deepEqual(cambiosDeContacto(valores, 1, cuenta), { telefonos: ['2222-0000'] })
})

test('errores del servidor: "telefonos" se marca en el primer teléfono', () => {
    assert.deepEqual(camposDelServidor(['provincia', 'telefonos']), ['provincia', 'telefono0'])
    assert.deepEqual(camposDelServidor(), [])
})
