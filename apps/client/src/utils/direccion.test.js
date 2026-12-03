import assert from 'node:assert/strict'
import test from 'node:test'
import {
    DIRECCION_VACIA, REGLAS_DE_LA_DIRECCION, direccionDelFormulario, mismaDireccion, textoDeLaDireccion,
    valoresDeLaDireccion,
} from './direccion.js'
import { validarCampos } from './validarCampos.js'

const SAN_PEDRO = { provincia: 'San José', canton: 'Montes de Oca', distrito: 'San Pedro', exacta: 'Del Mall 200 m norte' }

test('las cuatro partes son obligatorias y cada una dice qué falta', () => {
    assert.deepEqual(validarCampos(DIRECCION_VACIA, REGLAS_DE_LA_DIRECCION), {
        provincia: 'Elija la provincia.',
        canton: 'Indique el cantón.',
        distrito: 'Indique el distrito.',
        exacta: 'Indique la dirección exacta.',
    })
    assert.deepEqual(validarCampos(SAN_PEDRO, REGLAS_DE_LA_DIRECCION), {})
})

test('los valores del formulario salen de la dirección guardada', () => {
    assert.deepEqual(valoresDeLaDireccion(SAN_PEDRO), SAN_PEDRO)
    assert.deepEqual(valoresDeLaDireccion(null), DIRECCION_VACIA)
})

test('una dirección anterior a las cuatro partes deja la exacta y pide el resto', () => {
    const vieja = { provincia: null, canton: null, distrito: null, exacta: 'San Pedro, Montes de Oca' }
    assert.deepEqual(valoresDeLaDireccion(vieja), { ...DIRECCION_VACIA, exacta: 'San Pedro, Montes de Oca' })
})

test('al servidor va sin espacios en los extremos', () => {
    const valores = { provincia: 'San José', canton: ' Montes de Oca ', distrito: 'San Pedro ', exacta: '  Del Mall 200 m norte' }
    assert.deepEqual(direccionDelFormulario(valores), SAN_PEDRO)
})

test('compara las cuatro partes', () => {
    assert.equal(mismaDireccion(SAN_PEDRO, { ...SAN_PEDRO }), true)
    assert.equal(mismaDireccion(SAN_PEDRO, { ...SAN_PEDRO, distrito: 'Sabanilla' }), false)
    assert.equal(mismaDireccion(null, SAN_PEDRO), false)
})

test('en texto va de lo más cercano a lo más general', () => {
    assert.equal(textoDeLaDireccion(SAN_PEDRO), 'Del Mall 200 m norte, San Pedro, Montes de Oca, San José')
    assert.equal(textoDeLaDireccion({ provincia: null, canton: null, distrito: null, exacta: 'Barrio Escalante' }), 'Barrio Escalante')
    assert.equal(textoDeLaDireccion(null), '')
})
