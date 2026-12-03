import assert from 'node:assert/strict'
import test from 'node:test'
import { validarCampos } from './validarCampos.js'
import {
    LIMITES_DEL_CONTACTO, contactoInicial, contactoVacio, definicionDelContacto, mensajeDeContacto,
} from './contacto.js'

test('RF-56: marca todos los campos vacíos a la vez', () => {
    assert.deepEqual(Object.keys(validarCampos(contactoVacio, definicionDelContacto)), ['nombre', 'correo', 'asunto', 'mensaje'])
})

test('RF-56: rechaza un correo mal escrito y los textos más largos que el límite', () => {
    const errores = validarCampos({
        nombre: 'Ana',
        correo: 'ana@correo',
        asunto: 'a'.repeat(LIMITES_DEL_CONTACTO.asunto + 1),
        mensaje: 'Hola',
    }, definicionDelContacto)

    assert.deepEqual(Object.keys(errores), ['correo', 'asunto'])
    assert.equal(errores.asunto, `No puede pasar de ${LIMITES_DEL_CONTACTO.asunto} caracteres.`)
})

test('un mensaje completo no tiene errores', () => {
    const valores = { nombre: 'Ana', correo: 'ana@correo.test', asunto: 'Consulta', mensaje: 'Hola' }
    assert.deepEqual(validarCampos(valores, definicionDelContacto), {})
})

test('con sesión llena el nombre y el correo; sin sesión empieza vacío', () => {
    assert.deepEqual(contactoInicial({ nombre: 'Ana', correo: 'ana@correo.test' }), {
        ...contactoVacio, nombre: 'Ana', correo: 'ana@correo.test',
    })
    assert.deepEqual(contactoInicial(null), contactoVacio)
})

test('quita los espacios de los extremos antes de enviar', () => {
    assert.deepEqual(mensajeDeContacto({ nombre: ' Ana ', correo: 'ana@correo.test ', asunto: ' Hola', mensaje: '\nMensaje\n' }), {
        nombre: 'Ana', correo: 'ana@correo.test', asunto: 'Hola', mensaje: 'Mensaje',
    })
})
