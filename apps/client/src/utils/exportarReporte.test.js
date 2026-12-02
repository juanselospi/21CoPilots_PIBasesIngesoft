import assert from 'node:assert/strict'
import test from 'node:test'
import ExcelJS from 'exceljs'
import { aCsv, aExcel, celdaParaExportar, nombreDelArchivo, tablaParaExportar } from './exportarReporte.js'
import { columnasDelReporte, presentacionDe, totalesDelReporte } from './reportes.js'

const AHORA = new Date(2026, 11, 2, 9, 5)

// Como llega del servidor: los numeric de Postgres vienen como texto
const VENTAS_POR_CLIENTE = {
    datos: [
        { nombreCliente: 'Ana Mora', correoCliente: 'ana@correo.test', montoTotal: '1250.50', cantidadPedidos: 3, ultimaCompra: '2026-11-20' },
        { nombreCliente: '=HYPERLINK("x")', correoCliente: 'luis@correo.test', montoTotal: '80', cantidadPedidos: 1, ultimaCompra: '2026-11-03' },
    ],
    meta: {
        reporte: 'ventas-por-cliente',
        titulo: 'Ventas por cliente',
        desde: '2026-11-01',
        hasta: '2026-11-30',
        filtros: { cliente: null, top: 5 },
        totales: { montoTotal: '1330.50', cantidadPedidos: 4, clientes: 2 },
        moneda: 'USD',
    },
}

// Lo mismo que hace la pantalla antes de dibujar la tabla
function tablaDe({ datos, meta }, clave = meta.reporte) {
    const presentacion = presentacionDe(clave)
    const opciones = { formatoNumerico: presentacion.formatoNumerico, formatos: presentacion.formatos, primeras: presentacion.primeras, agrupacion: meta.filtros?.agrupacion }
    const columnas = columnasDelReporte(datos, opciones)
    return tablaParaExportar({ titulo: meta.titulo, meta, filas: datos, columnas, totales: totalesDelReporte(meta.totales, columnas, opciones), ahora: AHORA })
}

test('los montos y los conteos se exportan como números y lo demás como el texto de la tabla', () => {
    assert.deepEqual(celdaParaExportar('1250.50', 'moneda'), { valor: 1250.5, formato: 'moneda' })
    assert.deepEqual(celdaParaExportar(3, 'entero'), { valor: 3, formato: 'entero' })
    assert.deepEqual(celdaParaExportar('12.5', 'porcentaje'), { valor: 12.5, formato: 'porcentaje' })
    assert.deepEqual(celdaParaExportar('2026-11-20', 'fecha'), { valor: '2026-11-20', formato: 'fecha' })
    assert.deepEqual(celdaParaExportar(true, 'si-no'), { valor: 'Sí', formato: 'texto' })
    assert.deepEqual(celdaParaExportar('en_transito', 'estado-pedido').formato, 'texto')
    assert.deepEqual(celdaParaExportar(null, 'moneda'), { valor: null, formato: 'moneda' })

    // La hora va en la hora local, como en la tabla
    const local = new Date(2026, 10, 3, 14, 15)
    assert.deepEqual(celdaParaExportar(local.toISOString(), 'fecha-hora'), { valor: '2026-11-03 14:15', formato: 'fecha-hora' })
})

test('el archivo trae el período, los filtros, las columnas en orden y los totales de la pantalla', () => {
    const tabla = tablaDe(VENTAS_POR_CLIENTE)

    // El filtro de cliente vino vacío: no se aplicó, así que no se menciona
    assert.deepEqual(tabla.encabezado, [
        'Ventas por cliente',
        'Período: del 1 nov 2026 al 30 nov 2026',
        'Top: 5',
        'Montos en dólares (USD)',
        'Generado el 02/12/2026 09:05',
    ])

    assert.deepEqual(tabla.columnas.map(({ etiqueta }) => etiqueta), ['Nombre cliente', 'Correo cliente', 'Monto total', 'Cantidad pedidos', 'Última compra'])
    assert.deepEqual(tabla.filas[0].map(({ valor }) => valor), ['Ana Mora', 'ana@correo.test', 1250.5, 3, '2026-11-20'])
    assert.deepEqual(tabla.total.map(({ valor }) => valor), ['Total general', null, 1330.5, 4, null])
    assert.deepEqual(tabla.aparte, [{ etiqueta: 'Clientes', celda: { valor: 2, formato: 'numero' } }])
})

test('la matriz sale con el cliente primero y una columna por familia', () => {
    const tabla = tablaDe({
        datos: [{ correoCliente: 'ana@correo.test', nombreCliente: 'Ana', porFamilia: { Legos: '10', 'Video Juegos': '0' }, total: '10' }],
        meta: { reporte: 'matriz-cliente-familia', titulo: 'Matriz cliente × familia', desde: '2026-11-03', hasta: '2026-11-03', filtros: { cliente: null, familia: 'Legos' }, totales: { familias: ['Legos', 'Video Juegos'], porFamilia: { Legos: '10', 'Video Juegos': '0' }, total: '10' } },
    })
    assert.deepEqual(tabla.columnas.map(({ etiqueta }) => etiqueta), ['Nombre cliente', 'Correo cliente', 'Legos', 'Video Juegos', 'Total'])
    assert.deepEqual(tabla.filas[0].map(({ valor }) => valor), ['Ana', 'ana@correo.test', 10, 0, 10])
    assert.deepEqual(tabla.total.map(({ valor }) => valor), ['Total general', null, 10, 0, 10])
    assert.ok(tabla.encabezado.includes('Familia: Legos'))
    assert.match(tabla.encabezado[1], /^Período: el 3 nov/)
})

test('la agrupación se escribe como en el formulario', () => {
    const tabla = tablaDe({
        datos: [{ periodo: '2026-11-01', montoVendido: '50' }],
        meta: { reporte: 'ventas-por-periodo', titulo: 'Ventas por período', desde: '2026-11-01', hasta: '2026-11-30', filtros: { agrupacion: 'mes', familia: null, canal: null }, totales: null },
    })
    assert.ok(tabla.encabezado.includes('Agrupar: Por mes'))
    assert.equal(tabla.total, null)
    // El mes sale como en la tabla, no como la fecha en que empieza
    assert.equal(tabla.filas[0][0].formato, 'texto')
})

test('el CSV usa comas y punto decimal, escapa las comillas y no deja pasar fórmulas', () => {
    const csv = aCsv(tablaDe(VENTAS_POR_CLIENTE))
    assert.ok(csv.startsWith('\uFEFFVentas por cliente\r\n'))
    const lineas = csv.slice(1).split('\r\n')
    const inicio = lineas.indexOf('Nombre cliente,Correo cliente,Monto total,Cantidad pedidos,Última compra')
    assert.ok(inicio > 0)
    assert.equal(lineas[inicio - 1], '')
    assert.equal(lineas[inicio + 1], 'Ana Mora,ana@correo.test,1250.5,3,2026-11-20')
    assert.equal(lineas[inicio + 2], `"'=HYPERLINK(""x"")",luis@correo.test,80,1,2026-11-03`)
    assert.equal(lineas[inicio + 3], 'Total general,,1330.5,4,')
    assert.equal(lineas[inicio + 5], 'Clientes,2')
})

test('el Excel guarda los montos como números con formato de moneda y las fechas como fechas', async () => {
    const tabla = tablaDe(VENTAS_POR_CLIENTE)
    const bytes = await aExcel(tabla, ExcelJS)
    const libro = new ExcelJS.Workbook()
    await libro.xlsx.load(bytes)
    const hoja = libro.getWorksheet('Ventas por cliente')

    const filaDeEncabezados = tabla.encabezado.length + 2
    assert.equal(hoja.getCell(1, 1).value, 'Ventas por cliente')
    assert.deepEqual(hoja.getRow(filaDeEncabezados).values.slice(1), tabla.columnas.map(({ etiqueta }) => etiqueta))

    const primera = hoja.getRow(filaDeEncabezados + 1)
    assert.equal(primera.getCell(3).value, 1250.5)
    assert.match(primera.getCell(3).numFmt, /\$/)
    assert.equal(primera.getCell(4).value, 3)
    assert.deepEqual(primera.getCell(5).value, new Date(Date.UTC(2026, 10, 20)))
    // El texto que parece fórmula queda como texto
    assert.equal(hoja.getRow(filaDeEncabezados + 2).getCell(1).value, '=HYPERLINK("x")')

    const total = hoja.getRow(filaDeEncabezados + 3)
    assert.equal(total.getCell(1).value, 'Total general')
    assert.equal(total.getCell(3).value, 1330.5)
    assert.equal(hoja.getRow(filaDeEncabezados + 5).getCell(2).value, 2)
    assert.equal(hoja.views[0].ySplit, filaDeEncabezados)
})

test('el nombre del archivo lleva el reporte y el período', () => {
    assert.equal(nombreDelArchivo('ventas-por-cliente', { desde: '2026-11-01', hasta: '2026-11-30' }, 'csv'), 'ventas-por-cliente_2026-11-01_2026-11-30.csv')
})
