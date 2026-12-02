import assert from 'node:assert/strict'
import test from 'node:test'
import {
    CATEGORIAS, EVENTOS, cambioDeFecha, detalleDelValor, eventoEnCategoria, eventosDeCategoria, leerConsultaDeBitacora, nombreDeEntidad,
    usuarioDelFiltro,
} from './bitacora.js'

const textos = (valor) => detalleDelValor(valor).map(({ etiqueta, texto }) => `${etiqueta}: ${texto}`)

test('un cambio de margen se lee con sus nombres y porcentajes', () => {
    assert.deepEqual(textos({ porcentajeImportacion: 20, margenGanancia: 25 }), ['Importación: 20 %', 'Margen: 25 %'])
})

test('los estados se leen igual que en el resto del panel', () => {
    assert.deepEqual(textos({ estado: 'finalizado' }), ['Estado: Entregado'])
    assert.deepEqual(textos({ estado: 'en_transito' }), ['Estado: En tránsito'])
    assert.deepEqual(textos({ estado: 'descontinuado' }), ['Estado: Descontinuado'])
    assert.deepEqual(textos({ activo: false }), ['Estado: Inactivo'])
})

test('los valores que el servidor guarda como código se leen en palabras', () => {
    assert.deepEqual(textos({ tipo: 'venta_en_linea' }), ['Tipo: Venta en línea'])
    assert.deepEqual(textos({ metodoPago: 'sinpe_movil' }), ['Medio de pago: SINPE Móvil'])
    assert.deepEqual(textos({ canal: 'telefono' }), ['Canal: Teléfono'])
    assert.deepEqual(textos({ pago: 'aprobado' }), ['Pago: Aprobado'])
})

test('sin valor no hay nada que mostrar', () => {
    assert.deepEqual(detalleDelValor(null), [])
    assert.deepEqual(detalleDelValor(undefined), [])
})

test('se omite lo vacío y lo que la fila ya muestra', () => {
    assert.deepEqual(
        textos({ sku: 'LEG-001', cantidad: 3, motivo: null, fecha: '2026-11-03T18:00:00Z', correoAdministrador: 'a@b.test' }),
        ['Código: LEG-001', 'Cantidad: 3'],
    )
})

test('los campos sin nombre propio se leen en palabras, sin perder el dato', () => {
    assert.deepEqual(textos({ campoNuevoRaro: 7 }), ['Campo nuevo raro: 7'])
    assert.deepEqual(textos({ lista: { a: 1 } }), ['Lista: {"a":1}'])
    assert.deepEqual(textos({ sinCuenta: true }), ['Sin cuenta: Sí'])
})

test('las unidades repuestas de una cancelación se listan', () => {
    assert.deepEqual(textos({ unidadesRepuestas: [{ sku: 'A', cantidad: 2 }, { sku: 'B', cantidad: 1 }] }), ['Unidades repuestas: 2 × A, 1 × B'])
    assert.deepEqual(textos({ unidadesRepuestas: [] }), ['Unidades repuestas: Ninguna'])
})

test('una entidad desconocida se muestra tal cual', () => {
    assert.equal(nombreDeEntidad('administrador'), 'Empleado')
    assert.equal(nombreDeEntidad('otra'), 'otra')
})

test('la consulta ignora lo que no reconoce en la URL', () => {
    const leer = (texto) => leerConsultaDeBitacora(new URLSearchParams(texto))
    assert.deepEqual(leer('categoria=sesion&evento=inicio_sesion_fallido&usuario=Ana@Correo.test&desde=2026-11-01&hasta=2026-11-03&pagina=2'), {
        categoria: 'sesion', evento: 'inicio_sesion_fallido', usuario: 'ana@correo.test', desde: '2026-11-01', hasta: '2026-11-03', pagina: 2,
    })
    assert.deepEqual(leer('categoria=nada&evento=inventado&usuario=ana&desde=ayer&hasta=2026-13-45&pagina=-1'), {
        categoria: '', evento: '', usuario: '', desde: '', hasta: '', pagina: 0,
    })
    assert.equal(leer('evento=toString').evento, '')
    assert.equal(leer('categoria=toString').categoria, '')
    // Un evento de otra categoría no daría resultados: se ignora
    assert.equal(leer('categoria=pago&evento=inicio_sesion').evento, '')
})

test('un rango al revés en la URL no llega al servidor', () => {
    const { desde, hasta } = leerConsultaDeBitacora(new URLSearchParams('desde=2026-11-05&hasta=2026-11-01'))
    assert.equal(desde, '2026-11-05')
    assert.equal(hasta, '')
})

test('cambiar una fecha quita la otra solo si el rango queda al revés', () => {
    const rango = { desde: '2026-11-03', hasta: '2026-11-10' }
    assert.deepEqual(cambioDeFecha(rango, 'desde', '2026-11-05'), { desde: '2026-11-05' })
    assert.deepEqual(cambioDeFecha(rango, 'desde', '2026-11-20'), { desde: '2026-11-20', hasta: '' })
    assert.deepEqual(cambioDeFecha(rango, 'hasta', '2026-11-05'), { hasta: '2026-11-05' })
    assert.deepEqual(cambioDeFecha(rango, 'hasta', '2026-11-01'), { hasta: '2026-11-01', desde: '' })
    assert.deepEqual(cambioDeFecha(rango, 'hasta', ''), { hasta: '' })
    // El mismo día es un rango válido: el servidor incluye todo el día de «hasta»
    assert.deepEqual(cambioDeFecha(rango, 'hasta', '2026-11-03'), { hasta: '2026-11-03' })
})

test('cada evento del servidor tiene nombre y está en una sola categoría', () => {
    const porCategoria = Object.keys(CATEGORIAS).flatMap((categoria) => Object.keys(eventosDeCategoria(categoria)))
    assert.deepEqual([...porCategoria].sort(), Object.keys(EVENTOS).sort())
    assert.equal(new Set(porCategoria).size, porCategoria.length)
    // Los que agregó la HU-28
    for (const evento of ['inicio_sesion', 'inicio_sesion_fallido', 'inicio_sesion_bloqueado', 'cierre_sesion', 'pago_registrado',
        'pago_confirmado', 'pago_rechazado', 'factura_emitida', 'producto_creado', 'productos_importados', 'auditor_creado']) {
        assert.ok(EVENTOS[evento], evento)
    }
    assert.ok(eventoEnCategoria('factura_emitida', 'pago'))
    assert.ok(eventoEnCategoria('inicio_sesion_fallido', 'sesion'))
    assert.ok(!eventoEnCategoria('inicio_sesion_fallido', 'pedido'))
    assert.ok(eventoEnCategoria('pedido_modificado', ''))
    assert.deepEqual(eventosDeCategoria(''), EVENTOS)
})

test('los eventos de sesión dicen el motivo, el bloqueo y el rol en palabras', () => {
    assert.deepEqual(textos({ motivo: 'contrasena_incorrecta' }), ['Motivo: Contraseña incorrecta'])
    assert.deepEqual(textos({ motivo: 'correo_sin_cuenta' }), ['Motivo: El correo no tiene cuenta'])
    assert.deepEqual(textos({ motivo: 'cuenta_sin_acceso' }), ['Motivo: La cuenta no tiene acceso (desactivada)'])
    assert.deepEqual(textos({ motivo: 'durante_el_bloqueo' }), ['Motivo: Intentó mientras estaba bloqueado'])
    assert.deepEqual(textos({ segundos: 900 }), ['Bloqueado por: 15 min'])
    assert.deepEqual(textos({ segundos: 45 }), ['Bloqueado por: 45 s'])
    assert.deepEqual(textos({ rol: 'administrador' }), ['Rol: Administrador'])
    assert.deepEqual(textos({ rol: 'anonimo' }), ['Rol: Sin sesión'])
    assert.equal(nombreDeEntidad('sesion'), 'Sesión')
})

const sinEspacios = (lineas) => lineas.map((linea) => linea.replace(/\s/g, ' '))

test('los pagos y las facturas muestran el pedido, el monto y el motivo escrito', () => {
    assert.deepEqual(
        sinEspacios(textos({ estado: 'rechazado', pedido: 'ana@correo.test/3', monto: 25.5, metodoPago: 'sinpe_movil', motivo: 'No apareció en la cuenta' })),
        ['Estado: Rechazado', 'Pedido: ana@correo.test/3', 'Monto: $25,50', 'Medio de pago: SINPE Móvil', 'Motivo: No apareció en la cuenta'],
    )
    assert.deepEqual(textos({ pedido: 'ana@correo.test/3', numReferencia: 'REF-1' }), ['Pedido: ana@correo.test/3', 'Referencia del pago: REF-1'])
    assert.deepEqual(textos({ numFactura: 12, conComprobante: true }), ['Factura: 12', 'Con comprobante: Sí'])
    assert.equal(nombreDeEntidad('factura'), 'Factura')
    assert.equal(nombreDeEntidad('pago'), 'Pago')
})

test('el catálogo y las cuentas se leen con sus nombres', () => {
    assert.deepEqual(textos({ activa: false }), ['Estado: Inactiva'])
    assert.deepEqual(textos({ tasaImpuesto: 13, admiteContrapedido: true }), ['Impuesto: 13 %', 'Contrapedido: Sí'])
    assert.deepEqual(textos({ leidas: 10, importadas: 7, actualizadas: 2, rechazadas: 1 }), [
        'Filas leídas: 10', 'Importadas: 7', 'Actualizadas: 2', 'Rechazadas: 1',
    ])
    assert.equal(nombreDeEntidad('auditor'), 'Auditor')
    assert.equal(nombreDeEntidad('importacion'), 'Importación')
})

test('el filtro de usuario acepta solo un correo completo, en minúsculas', () => {
    assert.deepEqual(usuarioDelFiltro(' Ana@Correo.test '), { usuario: 'ana@correo.test', problema: null })
    assert.deepEqual(usuarioDelFiltro(''), { usuario: '', problema: null })
    assert.equal(usuarioDelFiltro('ana').usuario, null)
    assert.ok(usuarioDelFiltro('ana@correo').problema)
})
