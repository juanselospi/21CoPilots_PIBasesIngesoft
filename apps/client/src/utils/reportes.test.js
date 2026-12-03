import assert from 'node:assert/strict'
import test from 'node:test'
import {
    columnasDelReporte, consultaDelReporte, datosDelGrafico, etiquetaDeCampo, formatearEje, formatearValor, leerConsultaDeReportes,
    parametrosAlCambiarDeReporte, parametrosParaAbrir, periodoPorDefecto, presentacionDe, presentacionParaFilas, totalesDelReporte,
    textoDelFiltro, validarFiltrosDeReporte, valorDeCelda,
} from './reportes.js'

const MENU = [
    { clave: 'ventas-por-cliente', titulo: 'Ventas por cliente', filtros: ['cliente', 'top'] },
    { clave: 'ventas-por-periodo', titulo: 'Ventas por período', filtros: ['agrupacion', 'familia'] },
]

const sinEspacios = (texto) => texto.replace(/\s/g, ' ')

test('lee el reporte y los filtros de la URL e ignora lo que no sirve', () => {
    const { reporte, valores } = leerConsultaDeReportes(
        new URLSearchParams('reporte=ventas-por-cliente&desde=2026-11-01&hasta=2026-02-30&top=5&familia=Legos'),
        MENU,
    )
    assert.equal(reporte.clave, 'ventas-por-cliente')
    // La fecha que no existe se descarta y la familia no es un filtro de este reporte
    assert.deepEqual(valores, { desde: '2026-11-01', hasta: '', cliente: '', top: '5' })

    const alReves = leerConsultaDeReportes(new URLSearchParams('reporte=x&desde=2026-11-30&hasta=2026-11-01'), MENU)
    assert.equal(alReves.reporte, null)
    assert.deepEqual(alReves.valores, { desde: '2026-11-30', hasta: '' })
})

test('el período es obligatorio y los filtros se validan como en el servidor', () => {
    assert.deepEqual(Object.keys(validarFiltrosDeReporte({ desde: '', hasta: '' })), ['desde', 'hasta'])
    assert.ok(validarFiltrosDeReporte({ desde: '2026-11-30', hasta: '2026-11-01' }).hasta)
    assert.deepEqual(
        Object.keys(validarFiltrosDeReporte({ desde: '2026-11-01', hasta: '2026-11-30', cliente: 'ana', top: '101' }, ['cliente', 'top'])),
        ['cliente', 'top'],
    )
    assert.deepEqual(
        validarFiltrosDeReporte({ desde: '2026-11-15', hasta: '2026-11-15', cliente: 'ana@correo.test', top: '10' }, ['cliente', 'top']),
        {},
    )
})

test('al servidor van el período y solo los filtros del reporte con valor', () => {
    assert.deepEqual(
        consultaDelReporte({ desde: '2026-11-01', hasta: '2026-11-30', cliente: ' ana@correo.test ', top: '', familia: 'Legos' }, ['cliente', 'top']),
        { desde: '2026-11-01', hasta: '2026-11-30', cliente: 'ana@correo.test' },
    )
})

test('al cambiar de reporte conserva el período y los filtros que el nuevo también acepta', () => {
    assert.deepEqual(periodoPorDefecto('2026-11-29'), { desde: '2026-11-01', hasta: '2026-11-29' })

    const sinPeriodo = parametrosAlCambiarDeReporte(new URLSearchParams('top=5'), MENU[1], '2026-11-29')
    assert.equal(sinPeriodo.toString(), 'reporte=ventas-por-periodo&desde=2026-11-01&hasta=2026-11-29')

    const conPeriodo = parametrosAlCambiarDeReporte(
        new URLSearchParams('reporte=ventas-por-periodo&desde=2026-10-01&hasta=2026-10-31&familia=Legos&agrupacion=mes'),
        MENU[0],
        '2026-11-29',
    )
    assert.equal(conPeriodo.toString(), 'reporte=ventas-por-cliente&desde=2026-10-01&hasta=2026-10-31')
})

test('los encabezados salen del nombre del campo, con tildes', () => {
    assert.equal(etiquetaDeCampo('ticketPromedio'), 'Ticket promedio')
    assert.equal(etiquetaDeCampo('fechaUltimaCompra'), 'Fecha última compra')
    assert.equal(etiquetaDeCampo('porcentaje_participacion'), 'Porcentaje participación')
})

test('cada columna toma el formato de su nombre y de sus valores', () => {
    const filas = [
        { cliente: 'Ana', montoTotal: '1234.5', cantidadPedidos: 3, ticketPromedio: 411.5, participacion: 62.5, ultimaCompra: '2026-11-03', numCarrito: 12345 },
        { cliente: 'Luis', montoTotal: 740, cantidadPedidos: 1, ticketPromedio: 740, participacion: 37.5, ultimaCompra: null, numCarrito: 7 },
    ]
    const columnas = columnasDelReporte(filas)
    assert.deepEqual(
        columnas.map(({ clave, formato }) => [clave, formato]),
        [
            ['cliente', 'texto'], ['montoTotal', 'moneda'], ['cantidadPedidos', 'entero'], ['ticketPromedio', 'moneda'],
            ['participacion', 'porcentaje'], ['ultimaCompra', 'fecha'], ['numCarrito', 'texto'],
        ],
    )
    assert.equal(sinEspacios(formatearValor('1234.5', 'moneda')), sinEspacios(formatearValor(1234.5, 'moneda')))
    assert.match(formatearValor(1234.5, 'moneda'), /^\$/)
    assert.equal(formatearValor(62.5, 'porcentaje'), '62,5 %')
    assert.equal(formatearValor(null, 'moneda'), '—')
    assert.equal(formatearValor(12345, 'texto'), '12345')
})

test('el eje usa números completos hasta 10 000 y compactos desde ahí, igual en todas sus marcas', () => {
    assert.equal(sinEspacios(formatearEje(800, 'moneda', 1000)), '$800')
    assert.equal(sinEspacios(formatearEje(1000, 'moneda', 1000)), '$1 000')
    assert.equal(sinEspacios(formatearEje(5000, 'moneda', 20000)), '$5 mil')
    assert.equal(sinEspacios(formatearEje(18250, 'moneda', 20000)), '$18,3 mil')
    assert.equal(sinEspacios(formatearEje(-1250000, 'moneda', 2e6)), '-$1,3 M')
    assert.equal(formatearEje(25, 'porcentaje', 50), '25 %')
})

test('la presentación puede fijar el formato de una columna', () => {
    const filas = [{ familia: 'Legos', diferencia: -2.4 }]
    assert.equal(columnasDelReporte(filas)[1].formato, 'numero')
    assert.equal(columnasDelReporte(filas, presentacionDe('margen-por-familia'))[1].formato, 'porcentaje')
})

test('las ventas por semana o por mes muestran el período, no el primer día', () => {
    const filas = [{ periodo: '2026-11-01', monto: 10 }]
    assert.equal(columnasDelReporte(filas, { agrupacion: 'mes' })[0].formato, 'periodo-mes')
    assert.equal(formatearValor('2026-11-01', 'periodo-mes'), 'Noviembre de 2026')
    assert.equal(columnasDelReporte(filas, { agrupacion: 'dia' })[0].formato, 'fecha')
})

test('la matriz abre un objeto de montos en una columna por familia', () => {
    const filas = [
        { cliente: 'Ana', familias: { Legos: 10, 'Video Juegos': 5 }, total: 15 },
        { cliente: 'Luis', familias: { 'Trading Cards': 2 }, total: 2 },
    ]
    const columnas = columnasDelReporte(filas, presentacionDe('matriz-cliente-familia'))
    assert.deepEqual(columnas.map(({ etiqueta }) => etiqueta), ['Cliente', 'Legos', 'Video Juegos', 'Trading Cards', 'Total'])
    assert.ok(columnas.slice(1).every(({ formato }) => formato === 'moneda'))
    assert.equal(valorDeCelda(filas[1], columnas[1]), undefined)

    const { porColumna, aparte } = totalesDelReporte({ familias: { Legos: 10 }, total: 17, clientes: 2 }, columnas)
    assert.deepEqual(porColumna, { 'familias.Legos': 10, total: 17 })
    assert.deepEqual(aparte, [{ clave: 'clientes', etiqueta: 'Clientes', texto: '2', valor: 2, formato: 'numero' }])
})

test('en la matriz el nombre del cliente va primero y despues su correo, aunque el servidor los mande al reves', () => {
    const filas = [
        { correoCliente: 'ana@correo.test', nombreCliente: 'Ana', porFamilia: { Legos: 10, Funko: 0 }, total: 10 },
    ]
    const presentacion = presentacionDe('matriz-cliente-familia')

    const columnas = columnasDelReporte(filas, presentacion)

    assert.deepEqual(columnas.map(({ clave }) => clave), ['nombreCliente', 'correoCliente', 'porFamilia.Legos', 'porFamilia.Funko', 'total'])
    assert.equal(presentacion.columnaFija, true)
})

test('sin columnas pedidas primero el orden queda como lo manda el servidor', () => {
    const filas = [{ correoCliente: 'ana@correo.test', nombreCliente: 'Ana', monto: 5 }]

    assert.deepEqual(columnasDelReporte(filas).map(({ clave }) => clave), ['correoCliente', 'nombreCliente', 'monto'])
    assert.deepEqual(
        columnasDelReporte(filas, { primeras: ['noExiste', 'monto'] }).map(({ clave }) => clave),
        ['monto', 'correoCliente', 'nombreCliente'],
    )
})

test('el gráfico usa la columna de texto como etiqueta y la serie que pide la presentación', () => {
    const filas = [
        { familia: 'Legos', venta: 100, margenObtenido: 30, margenConfigurado: 35, unidades: 4 },
        { familia: 'Video Juegos', venta: 50, margenObtenido: 20, margenConfigurado: 25, unidades: 2 },
    ]
    const columnas = columnasDelReporte(filas)
    const margen = datosDelGrafico(filas, columnas, presentacionDe('margen-por-familia').grafico)
    assert.equal(margen.tipo, 'barras')
    assert.deepEqual(margen.etiquetas, ['Legos', 'Video Juegos'])
    assert.deepEqual(margen.series, [
        { nombre: 'Margen obtenido', valores: [30, 20] },
        { nombre: 'Margen configurado', valores: [35, 25] },
    ])
    assert.equal(margen.formato, 'porcentaje')

    // Sin patrón que coincida usa la primera columna de montos
    const pastel = datosDelGrafico(filas, columnas, { tipo: 'pastel', series: [/no-existe/] })
    assert.deepEqual(pastel.series, [{ nombre: 'Venta', valores: [100, 50] }])

    assert.equal(datosDelGrafico(filas, columnas, undefined), null)
    assert.equal(datosDelGrafico([], [], { tipo: 'barras' }), null)
})

test('el Top se recorta en el gráfico y lo avisa', () => {
    const filas = Array.from({ length: 12 }, (_, indice) => ({ cliente: `Cliente ${indice}`, monto: 100 - indice }))
    const datos = datosDelGrafico(filas, columnasDelReporte(filas), presentacionDe('ventas-por-cliente').grafico)
    assert.equal(datos.etiquetas.length, 10)
    assert.equal(datos.nota, 'Se muestran los primeros 10 de 12.')
})

test('en pedidos por estado el estado se lee como en el panel, en la tabla y en el grafico', () => {
    const filas = [
        { estado: 'en_transito', cantidadDePedidos: 4, pedidosPagados: 4, montoTotal: 747.71, horasPromedioDesdeElEstadoAnterior: 19 },
        { estado: 'finalizado', cantidadDePedidos: 169, pedidosPagados: 169, montoTotal: 36942.18, horasPromedioDesdeElEstadoAnterior: null },
    ]
    const presentacion = presentacionDe('pedidos-por-estado')

    const columnas = columnasDelReporte(filas, presentacion)
    const grafico = datosDelGrafico(filas, columnas, presentacion.grafico)

    assert.deepEqual(columnas.map(({ etiqueta }) => etiqueta), [
        'Estado', 'Cantidad de pedidos', 'Pedidos pagados', 'Monto total', 'Horas promedio desde el estado anterior',
    ])
    assert.deepEqual(columnas.map(({ formato }) => formato), ['estado-pedido', 'entero', 'entero', 'moneda', 'numero'])
    assert.equal(formatearValor('en_transito', 'estado-pedido'), 'En tránsito')
    assert.equal(formatearValor('finalizado', 'estado-pedido'), 'Entregado')
    assert.equal(formatearValor(null, 'numero'), '—')
    assert.deepEqual(grafico.etiquetas, ['En tránsito', 'Entregado'])
    assert.deepEqual(grafico.series, [{ nombre: 'Cantidad de pedidos', valores: [4, 169] }])
})

test('el margen por familia se abre por producto y el gráfico lo dice', () => {
    const margen = presentacionDe('margen-por-familia')
    const porFamilia = [{ familia: 'Legos', venta: 100, margenObtenido: 30, margenConfigurado: 30 }]
    const porProducto = [{ producto: 'Halcón Milenario', sku: 'LEG-001', venta: 100, margenObtenido: 30, margenConfigurado: 30 }]

    assert.equal(presentacionParaFilas(margen, porFamilia), margen)
    const abierta = presentacionParaFilas(margen, porProducto)
    assert.equal(abierta.grafico.titulo, 'Margen obtenido y configurado por producto')
    assert.equal(abierta.grafico.maximo, 10)
    assert.deepEqual(abierta.grafico.series, margen.grafico.series)

    // En el gráfico por producto la etiqueta es el nombre del producto y las barras, los dos márgenes
    const columnas = columnasDelReporte(porProducto, abierta)
    const grafico = datosDelGrafico(porProducto, columnas, abierta.grafico)
    assert.deepEqual(grafico.etiquetas, ['Halcón Milenario'])
    assert.deepEqual(grafico.series.map(({ nombre }) => nombre), ['Margen obtenido', 'Margen configurado'])

    // Un reporte que no se abre queda igual
    const cliente = presentacionDe('ventas-por-cliente')
    assert.equal(presentacionParaFilas(cliente, porProducto), cliente)
})

test('el inventario valorizado se abre por producto y sus columnas salen con su formato', () => {
    const inventario = presentacionDe('inventario-valorizado')
    const porFamilia = [{ familia: 'Funko Pop', productos: 5, existencias: 17, valor: 175.95, unidadesVendidas: 63, bajoMinimo: 1 }]
    const porProducto = [
        { producto: 'Funko Pop! Goku', sku: 'FUN-001', estado: 'activo', existencias: 2, existenciaMinima: 2, costoUnitario: 10.35, valor: 20.7, unidadesVendidas: 12 },
        { producto: 'Funko Pop! Pikachu', sku: 'FUN-002', estado: 'activo', existencias: 4, existenciaMinima: 2, costoUnitario: 10.35, valor: 41.4, unidadesVendidas: 9 },
    ]

    // Por familia: barras del valor, y la familia se puede abrir
    assert.equal(presentacionParaFilas(inventario, porFamilia), inventario)
    assert.equal(inventario.abrir.columna, 'familia')
    // Los conteos salen sin decimales, también en el Excel
    const columnasPorFamilia = columnasDelReporte(porFamilia, inventario)
    for (const clave of ['productos', 'existencias', 'unidadesVendidas', 'bajoMinimo']) {
        assert.equal(columnasPorFamilia.find((columna) => columna.clave === clave).formato, 'entero', clave)
    }
    const bajoMinimo = presentacionDe('productos-bajo-minimo')
    const columnasBajoMinimo = columnasDelReporte([{ producto: 'Goku', sku: 'FUN-001', existencias: 1, existenciaMinima: 5, faltan: 4 }], bajoMinimo)
    assert.equal(columnasBajoMinimo.find((columna) => columna.clave === 'faltan').formato, 'entero')
    const graficoPorFamilia = datosDelGrafico(porFamilia, columnasDelReporte(porFamilia, inventario), inventario.grafico)
    assert.deepEqual(graficoPorFamilia.etiquetas, ['Funko Pop'])
    assert.deepEqual(graficoPorFamilia.series[0].valores, [175.95])

    // Abierta: el gráfico es del valor por producto
    const abierta = presentacionParaFilas(inventario, porProducto)
    assert.equal(abierta.grafico.titulo, 'Valor del inventario de la familia por producto')
    const columnas = columnasDelReporte(porProducto, abierta)
    const formatoDe = (clave) => columnas.find((columna) => columna.clave === clave).formato
    assert.equal(formatoDe('existencias'), 'entero')
    assert.equal(formatoDe('existenciaMinima'), 'entero')
    assert.equal(formatoDe('costoUnitario'), 'moneda')
    assert.equal(formatoDe('valor'), 'moneda')
    assert.equal(formatoDe('unidadesVendidas'), 'entero')
    const grafico = datosDelGrafico(porProducto, columnas, abierta.grafico)
    assert.deepEqual(grafico.etiquetas, ['Funko Pop! Goku', 'Funko Pop! Pikachu'])
    assert.deepEqual(grafico.series[0].valores, [20.7, 41.4])

    // El reporte bajo mínimo no lleva gráfico
    assert.equal(presentacionDe('productos-bajo-minimo').grafico, undefined)
})

test('abrir una familia la pone como filtro con el período que se ve, y volver la quita', () => {
    const actuales = new URLSearchParams('reporte=margen-por-familia')
    const periodo = { desde: '2026-09-01', hasta: '2026-11-30' }

    const abierta = parametrosParaAbrir(actuales, 'familia', 'Video Juegos', periodo)
    assert.equal(abierta.toString(), 'reporte=margen-por-familia&desde=2026-09-01&hasta=2026-11-30&familia=Video+Juegos')
    assert.equal(actuales.toString(), 'reporte=margen-por-familia')

    assert.equal(parametrosParaAbrir(abierta, 'familia', null, periodo).toString(), 'reporte=margen-por-familia&desde=2026-09-01&hasta=2026-11-30')
})

test('las ventas de una familia se abren por producto en el pastel', () => {
    const familia = presentacionDe('ventas-por-familia')
    const porProducto = [
        { producto: 'Booster de Pokémon', sku: 'PKM-001', unidadesVendidas: 10, montoVendido: 300, participacionEnLaFamilia: 75 },
        { producto: 'Mazo inicial', sku: 'PKM-002', unidadesVendidas: 2, montoVendido: 100, participacionEnLaFamilia: 25 },
    ]
    const abierta = presentacionParaFilas(familia, porProducto)
    assert.equal(abierta.grafico.tipo, 'pastel')
    assert.equal(abierta.grafico.titulo, 'Participación de cada producto en las ventas de la familia')

    const columnas = columnasDelReporte(porProducto, abierta)
    assert.equal(columnas.find(({ clave }) => clave === 'participacionEnLaFamilia').formato, 'porcentaje')
    const grafico = datosDelGrafico(porProducto, columnas, abierta.grafico)
    assert.deepEqual(grafico.etiquetas, ['Booster de Pokémon', 'Mazo inicial'])
    assert.deepEqual(grafico.series[0].valores, [300, 100])

    // La participación de la familia en el período va aparte, como porcentaje
    const { aparte } = totalesDelReporte({ montoVendido: 400, participacionEnLaFamilia: 100, participacionDeLaFamiliaEnElPeriodo: 17.5 }, columnas)
    assert.deepEqual(aparte.map(({ etiqueta, texto }) => [etiqueta, sinEspacios(texto)]), [['Participación de la familia en el período', '17,5 %']])
})

test('la bitácora de pedidos se filtra por el correo del usuario', () => {
    const periodo = { desde: '2026-11-01', hasta: '2026-11-30' }
    assert.deepEqual(Object.keys(validarFiltrosDeReporte({ ...periodo, usuario: 'empleado' }, ['usuario'])), ['usuario'])
    assert.deepEqual(validarFiltrosDeReporte({ ...periodo, usuario: 'empleado@correo.test' }, ['usuario']), {})
    assert.deepEqual(
        consultaDelReporte({ ...periodo, usuario: ' empleado@correo.test ' }, ['usuario']),
        { ...periodo, usuario: 'empleado@correo.test' },
    )
})

test('en la bitácora de pedidos cada cambio dice quién, cuándo, qué cambió y sus valores', () => {
    const filas = [
        {
            fecha: '2026-11-23T19:49:15.000Z', numeroDePedido: '7', correoDelCliente: 'ana@correo.test',
            usuario: 'Empleado', correoDelUsuario: 'empleado@correo.test', cambio: 'pedido_cancelado',
            valorAnterior: { estado: 'procesado' },
            valorNuevo: { estado: 'cancelado', unidadesRepuestas: [{ sku: 'FUN-002', cantidad: 2 }], creditoOtorgado: 0 },
        },
        // Quitar una línea deja solo el crédito como valor nuevo: no se abre en columnas aunque sea un número
        {
            fecha: '2026-11-20T15:00:00.000Z', numeroDePedido: '4', correoDelCliente: 'luis@correo.test',
            usuario: 'Empleado', correoDelUsuario: 'empleado@correo.test', cambio: 'pedido_modificado',
            valorAnterior: { sku: 'LIQ-001', cantidad: 4, precioUnitario: 2.16 },
            valorNuevo: { creditoOtorgado: 8.64 },
        },
    ]
    const presentacion = presentacionDe('bitacora-de-pedidos')

    const columnas = columnasDelReporte(filas, presentacion)

    assert.deepEqual(columnas.map(({ etiqueta }) => etiqueta), [
        'Fecha', 'Número de pedido', 'Correo del cliente', 'Usuario', 'Correo del usuario', 'Cambio', 'Valor anterior', 'Valor nuevo',
    ])
    assert.deepEqual(columnas.map(({ formato }) => formato), [
        'fecha-hora', 'texto', 'texto', 'texto', 'texto', 'evento-bitacora', 'detalle', 'detalle',
    ])
    const celda = (fila, clave) => sinEspacios(formatearValor(fila[clave], columnas.find((columna) => columna.clave === clave).formato))
    assert.equal(celda(filas[0], 'cambio'), 'Pedido cancelado')
    assert.equal(celda(filas[0], 'valorAnterior'), 'Estado: Procesado')
    assert.equal(celda(filas[0], 'valorNuevo'), 'Estado: Cancelado · Unidades repuestas: 2 × FUN-002 · Crédito a favor: $0,00')
    assert.equal(celda(filas[1], 'cambio'), 'Pedido modificado')
    assert.equal(celda(filas[1], 'valorAnterior'), 'Código: LIQ-001 · Cantidad: 4 · Precio unitario: $2,16')
    assert.equal(celda(filas[1], 'valorNuevo'), 'Crédito a favor: $8,64')

    // Los totales no tienen columna: salen aparte
    const { porColumna, aparte } = totalesDelReporte({ cambios: 2, pedidosModificados: 2, usuarios: 1 }, columnas, presentacion)
    assert.equal(porColumna, null)
    assert.deepEqual(aparte.map(({ etiqueta, texto }) => [etiqueta, texto]), [['Cambios', '2'], ['Pedidos modificados', '2'], ['Usuarios', '1']])
})

test('el canal del reporte por período es una lista, se lee con su nombre y uno que no existe en la URL se ignora', () => {
    const menu = [{ clave: 'ventas-por-periodo', titulo: 'Ventas por período', filtros: ['agrupacion', 'familia', 'canal'] }]
    const leer = (canal) => leerConsultaDeReportes(new URLSearchParams({ reporte: 'ventas-por-periodo', desde: '2026-11-01', hasta: '2026-11-30', canal }), menu).valores.canal

    assert.equal(leer('whatsapp'), 'whatsapp')
    assert.equal(leer('tienda'), '')
    assert.equal(textoDelFiltro('canal', 'web'), 'Tienda en línea')
    assert.equal(textoDelFiltro('agrupacion', 'mes'), 'Por mes')
    assert.equal(textoDelFiltro('familia', 'Legos'), 'Legos')
})

test('«Última venta» de los productos sin ventas es una fecha aunque venga vacía en todas las filas', () => {
    const filas = [{ producto: 'Halcón', sku: 'LEG-001', familia: 'Legos', existencias: 3, ultimaVenta: null, diasSinVender: null }]
    const columnas = columnasDelReporte(filas, presentacionDe('productos-sin-ventas'))

    assert.equal(columnas.find(({ clave }) => clave === 'ultimaVenta').formato, 'fecha-hora')
    assert.ok(!columnas.some(({ formato }) => formato === 'moneda'))
})
