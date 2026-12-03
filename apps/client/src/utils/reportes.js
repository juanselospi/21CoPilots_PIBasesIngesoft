// Reglas y textos de la pantalla «Reportes» del panel.
//
// El servidor dice qué reportes hay y qué filtros acepta cada uno (GET /api/reportes), y cada
// reporte responde filas planas. Las columnas, su formato (moneda, porcentaje, fecha…) y el
// gráfico se deducen de esas filas, así un reporte nuevo del servidor se ve sin tocar el cliente;
// PRESENTACIONES solo afina lo que no se puede deducir, como el tipo de gráfico.

import { priceFormat } from '../components/product-card/productFormat.js'
import { dateTimeFormat } from '../pages/merchandise/merchandiseFormat.js'
import { fechaCorta, tituloDelMes } from './calendario.js'
import { EVENTOS, detalleDelValor } from './bitacora.js'
import { CANALES, ESTADOS } from './pedidosAdmin.js'

// Igual que el servidor (validar-consulta-de-reporte.js)
export const TOP_MAXIMO = 100
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T/
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const AGRUPACIONES = [
    { value: 'dia', label: 'Por día' },
    { value: 'semana', label: 'Por semana' },
    { value: 'mes', label: 'Por mes' },
]

// Cómo se pide cada filtro en el formulario; uno que el cliente todavía no conoce sale como texto
export const FILTROS = {
    familia: { etiqueta: 'Familia', control: 'familia' },
    producto: { etiqueta: 'Producto', control: 'texto', placeholder: 'Código, como LEG-001' },
    cliente: { etiqueta: 'Cliente', control: 'texto', tipo: 'email', placeholder: 'Correo del cliente' },
    usuario: { etiqueta: 'Usuario', control: 'texto', tipo: 'email', placeholder: 'Correo del administrador o empleado' },
    top: { etiqueta: 'Top', control: 'numero', placeholder: 'Todos' },
    agrupacion: { etiqueta: 'Agrupar', control: 'agrupacion' },
    canal: { etiqueta: 'Canal', control: 'canal' },
}

// Los canales por los que entra un pedido, para el filtro del reporte de ventas por período
export const CANALES_DE_REPORTE = Object.entries(CANALES).map(([value, label]) => ({ value, label }))

// Cómo se lee el valor de un filtro en el encabezado del archivo exportado
export function textoDelFiltro(nombre, valor) {
    if (nombre === 'agrupacion') return AGRUPACIONES.find(({ value }) => value === valor)?.label ?? valor
    if (nombre === 'canal') return CANALES[valor] ?? valor
    return valor
}

export const filtroDe = (nombre) => FILTROS[nombre] ?? { etiqueta: etiquetaDeCampo(nombre), control: 'texto' }

/**
 * Lo que el cliente sabe de cada reporte y el servidor no dice: una descripción corta, qué gráfico lleva y qué columnas
 * usa. `etiqueta` y `series` son patrones que se buscan en los nombres de las columnas; si ninguno
 * coincide se usa la primera columna de texto y la primera de montos.
 * `maximo` recorta el gráfico a las primeras filas (la tabla las muestra todas).
 * `formatoNumerico` es el formato de los números cuyo nombre no lo dice (las familias de la matriz) y
 * `formatos` fija el de una columna por su nombre.
 */
// Una familia se abre por producto: filtrado por familia, el servidor responde una fila por cada producto de ella
const ABRIR_FAMILIA = {
    columna: 'familia',
    filtro: 'familia',
    accion: (familia) => `Ver ${familia} por producto`,
    abierta: (familia) => `Productos de ${familia}`,
    volver: 'Todas las familias',
}

export const PRESENTACIONES = {
    'ventas-por-cliente': {
        descripcion: 'Monto comprado, cantidad de pedidos, ticket promedio y última compra de cada cliente, de mayor a menor.',
        grafico: { tipo: 'barras-horizontales', titulo: 'Monto comprado por cliente', series: [/monto|total/i], maximo: 10 },
    },
    'ventas-por-familia': {
        descripcion: 'Monto y unidades vendidas por familia, con su participación sobre el total del período. Abra una familia para verla por producto.',
        grafico: { tipo: 'pastel', titulo: 'Participación de cada familia en las ventas', series: [/monto|venta/i] },
        abrir: { ...ABRIR_FAMILIA, grafico: { titulo: 'Participación de cada producto en las ventas de la familia' } },
    },
    'margen-por-familia': {
        descripcion: 'Venta, costo, utilidad y margen real de cada familia frente al margen configurado. Abra una familia para verla por producto.',
        grafico: {
            tipo: 'barras',
            titulo: 'Margen obtenido y configurado por familia',
            etiqueta: [/familia/i],
            series: [/margen.*(obtenido|real)/i, /margen.*configurado/i],
        },
        // La diferencia entre los dos márgenes, en puntos porcentuales
        formatos: { diferencia: 'porcentaje' },
        abrir: { ...ABRIR_FAMILIA, grafico: { titulo: 'Margen obtenido y configurado por producto', maximo: 10 } },
    },
    'ventas-por-periodo': {
        descripcion: 'Ventas por día, semana o mes, con la variación respecto al período anterior.',
        grafico: { tipo: 'lineas', titulo: 'Evolución de las ventas', series: [/monto|venta|total/i] },
    },
    'matriz-cliente-familia': {
        descripcion: 'Lo que compró cada cliente en cada familia, con totales por fila y por columna.',
        formatoNumerico: 'moneda',
        // Con muchas familias la tabla se desliza de lado, el nombre va primero y se queda fijo
        primeras: ['nombreCliente', 'correoCliente'],
        columnaFija: true,
    },
    'inventario-valorizado': {
        descripcion: 'Existencias y valor al día de hoy, por familia; unidades vendidas en el período. Abra una familia para verla por producto.',
        grafico: { tipo: 'barras', titulo: 'Valor del inventario por familia', etiqueta: [/familia/i], series: [/valor/i] },
        abrir: { ...ABRIR_FAMILIA, grafico: { titulo: 'Valor del inventario de la familia por producto' } },
        // Son conteos: sin decimales, también en el Excel
        formatos: { productos: 'entero', bajoMinimo: 'entero' },
    },
    'productos-bajo-minimo': {
        descripcion: 'Productos activos con las existencias en su mínimo o por debajo, los que más faltan primero; «Faltan 0» quiere decir que está justo en su mínimo. Las unidades vendidas son las del período.',
        // Unidades que faltan para llegar al mínimo
        formatos: { faltan: 'entero' },
    },
    'pedidos-por-estado': {
        descripcion: 'Cantidad y monto de los pedidos en cada estado y el tiempo promedio entre estados.',
        grafico: { tipo: 'barras', titulo: 'Pedidos por estado', etiqueta: [/estado/i], series: [/cantidad|pedidos/i] },
        // El servidor manda el estado como lo guarda (en_transito), en pantalla sale como en el resto del panel
        formatos: { estado: 'estado-pedido' },
    },
    'bitacora-de-pedidos': {
        descripcion: 'Cada cambio que un administrador o empleado le hizo a un pedido: quién, cuándo y qué cambió (líneas, estado y cancelación), con el valor anterior y el nuevo.',
        // El cambio llega como el evento de la bitácora; los valores son objetos, aunque solo traigan números
        formatos: { cambio: 'evento-bitacora', valorAnterior: 'detalle', valorNuevo: 'detalle' },
    },
    'productos-mas-vendidos': {
        descripcion: 'Los diez más vendidos por unidades y los diez más vendidos por monto, con su lugar en cada lista.',
        grafico: { tipo: 'barras-horizontales', titulo: 'Los más vendidos por unidades', series: [/unidades/i], maximo: 10 },
        // Son lugares en la lista, no montos
        formatos: { lugarPorUnidades: 'entero', lugarPorMonto: 'entero' },
    },
    'productos-sin-ventas': {
        descripcion: 'Productos activos que no se vendieron en el período, los que llevan más tiempo sin venderse primero.',
        // Cuando ninguno se vendió nunca la columna viene vacía y su nombre la haría pasar por un monto
        formatos: { ultimaVenta: 'fecha-hora' },
    },
}

export const presentacionDe = (clave) => PRESENTACIONES[clave] ?? {}

/**
 * La presentación según las filas que llegaron. Un reporte que se abre (el margen por familia)
 * viene ya abierto cuando sus filas no traen la columna que se abre: entonces el gráfico usa el
 * título y el largo de `abrir.grafico`.
 */
export function presentacionParaFilas(presentacion, filas) {
    const { abrir } = presentacion
    if (!abrir || filas.length === 0 || Object.hasOwn(filas[0], abrir.columna)) return presentacion
    return { ...presentacion, grafico: { ...presentacion.grafico, ...abrir.grafico } }
}

/**
 * Los parámetros de la URL para abrir una fila, que es filtrar el reporte por su valor, o para
 * volver a verlas todas con `valor` en null. Conserva el período que se está viendo.
 */
export function parametrosParaAbrir(actuales, filtro, valor, { desde, hasta }) {
    const siguiente = new URLSearchParams(actuales)
    siguiente.set('desde', desde)
    siguiente.set('hasta', hasta)
    if (valor === null) siguiente.delete(filtro)
    else siguiente.set(filtro, valor)
    return siguiente
}

// Filtros

const esFechaReal = (valor) => FECHA.test(valor) && !Number.isNaN(new Date(`${valor}T00:00:00Z`).getTime())
    && new Date(`${valor}T00:00:00Z`).toISOString().slice(0, 10) === valor

// «Del 1 nov 2026 al 30 nov 2026», o «El 3 nov 2026» si es un solo día
export const periodoComoTexto = (desde, hasta) => (desde === hasta ? `El ${fechaCorta(desde)}` : `Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`)

// Del primer día del mes hasta hoy
export const periodoPorDefecto = (hoy) => ({ desde: `${hoy.slice(0, 7)}-01`, hasta: hoy })

/**
 * El reporte abierto y sus filtros viven en la URL (?reporte=…&desde=…). Lo que no se reconoce
 * se ignora, para que un enlace viejo no termine en un error.
 * @returns `{ reporte, valores }`: el reporte del menú (o null) y los valores como texto ('' sin valor)
 */
export function leerConsultaDeReportes(parametros, reportes = []) {
    const reporte = reportes.find(({ clave }) => clave === parametros.get('reporte')) ?? null
    const fecha = (nombre) => {
        const valor = parametros.get(nombre) ?? ''
        return esFechaReal(valor) ? valor : ''
    }
    const desde = fecha('desde')
    const hasta = fecha('hasta')
    const valores = { desde, hasta: desde && hasta && desde > hasta ? '' : hasta }
    for (const filtro of reporte?.filtros ?? []) valores[filtro] = parametros.get(filtro) ?? ''
    if (valores.canal && !Object.hasOwn(CANALES, valores.canal)) valores.canal = ''
    return { reporte, valores }
}

/** Los problemas del formulario, campo por campo; vacío si se puede pedir el reporte. */
export function validarFiltrosDeReporte(valores, filtros = []) {
    const errores = {}
    if (!valores.desde) errores.desde = 'Indique la fecha inicial del período.'
    if (!valores.hasta) errores.hasta = 'Indique la fecha final del período.'
    if (valores.desde && valores.hasta && valores.desde > valores.hasta) {
        errores.hasta = 'La fecha final no puede ser anterior a la inicial.'
    }
    const leer = (filtro) => String(valores[filtro] ?? '').trim()
    if (filtros.includes('cliente') && leer('cliente') && !CORREO.test(leer('cliente'))) {
        errores.cliente = 'Escriba el correo del cliente, como ana@correo.com.'
    }
    if (filtros.includes('usuario') && leer('usuario') && !CORREO.test(leer('usuario'))) {
        errores.usuario = 'Escriba el correo del usuario, como empleado@correo.com.'
    }
    if (filtros.includes('top') && leer('top')) {
        const top = Number(leer('top'))
        if (!/^\d+$/.test(leer('top')) || top < 1 || top > TOP_MAXIMO) {
            errores.top = `El Top tiene que ser un número entero de 1 a ${TOP_MAXIMO}.`
        }
    }
    return errores
}

/** Lo que se manda al servidor: el período y solo los filtros de este reporte que tienen valor. */
export function consultaDelReporte(valores, filtros = []) {
    const consulta = { desde: valores.desde, hasta: valores.hasta }
    for (const filtro of filtros) {
        const valor = String(valores[filtro] ?? '').trim()
        if (valor) consulta[filtro] = valor
    }
    return consulta
}

/**
 * Los parámetros de la URL al abrir otro reporte: conserva el período (o pone el del mes) y los
 * filtros que el nuevo reporte también acepta.
 */
export function parametrosAlCambiarDeReporte(actuales, reporte, hoy) {
    const { valores } = leerConsultaDeReportes(actuales, [])
    const periodo = valores.desde && valores.hasta ? valores : periodoPorDefecto(hoy)
    const siguiente = new URLSearchParams({ reporte: reporte.clave, desde: periodo.desde, hasta: periodo.hasta })
    for (const filtro of reporte.filtros) {
        const valor = actuales.get(filtro)
        if (valor) siguiente.set(filtro, valor)
    }
    return siguiente
}

// Columnas y formatos

const PALABRAS = {
    agrupacion: 'agrupación',
    categoria: 'categoría',
    codigo: 'código',
    descripcion: 'descripción',
    dias: 'días',
    minima: 'mínima',
    minimo: 'mínimo',
    numero: 'número',
    participacion: 'participación',
    periodo: 'período',
    ultima: 'última',
    ultimo: 'último',
    variacion: 'variación',
    accion: 'acción',
    sku: 'SKU',
}

// «ticketPromedio» -> «Ticket promedio», «fechaUltimaCompra» -> «Fecha última compra»
export function etiquetaDeCampo(campo) {
    const palabras = String(campo)
        .replace(/([a-záéíóúñ0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map((palabra) => PALABRAS[palabra] ?? palabra)
    const frase = palabras.join(' ')
    return frase.charAt(0).toUpperCase() + frase.slice(1)
}

const NUMERICO = /^-?\d+(\.\d+)?$/
const esNumero = (valor) => (typeof valor === 'number' && Number.isFinite(valor)) || (typeof valor === 'string' && NUMERICO.test(valor))

// Postgres manda los numeric como texto
export const aNumero = (valor) => (valor === null || valor === undefined || valor === '' ? null : Number(valor))

// Por el nombre: el orden importa («cantidadDeVentas» es un conteo, no un monto)
const IDENTIFICADOR = /^(id|num|numero)([A-Z_]|$)|carrito|cedula|codigo|sku|telefono/i
const PORCENTAJE = /porcentaje|participacion|margen|variacion/i
const CONTEO = /cantidad|unidades|pedidos|existencia|stock|conteo/i
const MONTO = /monto|venta|costo|utilidad|ticket|valor|precio|importe|total|subtotal|impuesto/i

function formatoPorNombre(campo, porDefecto) {
    if (IDENTIFICADOR.test(campo)) return 'texto'
    if (PORCENTAJE.test(campo)) return 'porcentaje'
    if (CONTEO.test(campo)) return 'entero'
    if (MONTO.test(campo)) return 'moneda'
    return porDefecto
}

/** El formato de una columna a partir de su nombre y de los valores que trae. */
export function formatoDeColumna(campo, valores, { formatoNumerico = 'numero' } = {}) {
    const conValor = valores.filter((valor) => valor !== null && valor !== undefined && valor !== '')
    if (conValor.length === 0) return formatoPorNombre(campo, 'texto')
    if (conValor.every((valor) => typeof valor === 'boolean')) return 'si-no'
    if (conValor.every((valor) => typeof valor === 'string' && FECHA.test(valor))) return 'fecha'
    if (conValor.every((valor) => typeof valor === 'string' && FECHA_HORA.test(valor))) return 'fecha-hora'
    if (conValor.every(esNumero)) return formatoPorNombre(campo, formatoNumerico)
    if (conValor.some((valor) => typeof valor === 'object')) return 'detalle'
    return 'texto'
}

const NUMERO = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2 })
const ENTERO = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 0 })

const FORMATOS = {
    moneda: (valor) => priceFormat.format(aNumero(valor)),
    porcentaje: (valor) => `${NUMERO.format(aNumero(valor))} %`,
    entero: (valor) => ENTERO.format(aNumero(valor)),
    numero: (valor) => NUMERO.format(aNumero(valor)),
    fecha: (valor) => fechaCorta(valor),
    'fecha-hora': (valor) => dateTimeFormat.format(new Date(valor)),
    'periodo-semana': (valor) => `Semana del ${fechaCorta(valor)}`,
    'periodo-mes': (valor) => tituloDelMes(valor),
    'si-no': (valor) => (valor ? 'Sí' : 'No'),
    'estado-pedido': (valor) => ESTADOS[valor] ?? String(valor),
    'evento-bitacora': (valor) => EVENTOS[valor] ?? String(valor),
    detalle: (valor) => detalleDelValor(valor).map(({ etiqueta, texto }) => `${etiqueta}: ${texto}`).join(' · ') || '—',
    texto: (valor) => (Array.isArray(valor) ? valor.join(', ') : String(valor)),
}

/** El valor como se muestra en la tabla; sin valor, una raya. */
export function formatearValor(valor, formato = 'texto') {
    if (valor === null || valor === undefined || valor === '') return '—'
    return (FORMATOS[formato] ?? FORMATOS.texto)(valor)
}

// En los ejes del gráfico: completos hasta 10 000 («$2 500») y compactos desde ahí («$12,5 mil»,
// «$1,2 M»). Intl en es-CR mezcla «k» y «K» según el tamaño, por eso el compacto es propio.
// `escala` es el valor más grande del eje, para que todas sus marcas usen el mismo estilo.
const UN_DECIMAL = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 1 })

function compacto(absoluto) {
    if (absoluto >= 1e6) return `${UN_DECIMAL.format(absoluto / 1e6)} M`
    if (absoluto >= 1e3) return `${UN_DECIMAL.format(absoluto / 1e3)} mil`
    return UN_DECIMAL.format(absoluto)
}

export function formatearEje(valor, formato, escala = valor) {
    const signo = valor < 0 ? '-' : ''
    const absoluto = Math.abs(valor)
    if (Math.abs(escala) >= 10000) {
        const numero = compacto(absoluto)
        if (formato === 'moneda') return `${signo}$${numero}`
        return formato === 'porcentaje' ? `${signo}${numero} %` : `${signo}${numero}`
    }
    if (formato === 'moneda') return `${signo}$${ENTERO.format(absoluto)}`
    return formato === 'porcentaje' ? `${signo}${NUMERO.format(absoluto)} %` : `${signo}${NUMERO.format(absoluto)}`
}

const NUMERICOS = new Set(['moneda', 'porcentaje', 'entero', 'numero'])
export const esFormatoNumerico = (formato) => NUMERICOS.has(formato)

const esObjetoDeNumeros = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor)
    && Object.values(valor).every((dato) => dato === null || esNumero(dato))

/**
 * Las columnas de la tabla en el orden en que llegan los campos. Un campo que trae un objeto de
 * números (las familias de la matriz cliente × familia) se abre en una columna por cada llave.
 * @returns [{ clave, ruta, etiqueta, formato }]; `ruta` es el camino del valor dentro de la fila
 */
export function columnasDelReporte(filas, { formatoNumerico, agrupacion, formatos = {}, primeras = [] } = {}) {
    const encontrados = []
    for (const fila of filas) for (const campo of Object.keys(fila)) if (!encontrados.includes(campo)) encontrados.push(campo)
    // Los que pide la presentacion van primero y en ese orden, el resto queda como llego
    const campos = [...primeras.filter((campo) => encontrados.includes(campo)), ...encontrados.filter((campo) => !primeras.includes(campo))]

    const columnas = campos.flatMap((campo) => {
        const valores = filas.map((fila) => fila[campo])
        const conValor = valores.filter((valor) => valor !== null && valor !== undefined)
        // Un formato que pide la presentación gana: la bitácora trae objetos que no se abren en columnas
        if (!formatos[campo] && conValor.length > 0 && conValor.every(esObjetoDeNumeros)) {
            const llaves = []
            for (const valor of conValor) for (const llave of Object.keys(valor)) if (!llaves.includes(llave)) llaves.push(llave)
            const formato = formatoPorNombre(campo, formatoNumerico ?? 'numero')
            return llaves.map((llave) => ({ clave: `${campo}.${llave}`, ruta: [campo, llave], etiqueta: llave, formato }))
        }
        const formato = formatos[campo] ?? formatoDeColumna(campo, valores, { formatoNumerico })
        return [{ clave: campo, ruta: [campo], etiqueta: etiquetaDeCampo(campo), formato }]
    })

    // Las ventas por semana o por mes traen la fecha en que empieza cada una
    const periodo = columnas.find(({ formato }) => formato === 'fecha')
    if (periodo && (agrupacion === 'semana' || agrupacion === 'mes')) periodo.formato = `periodo-${agrupacion}`
    return columnas
}

export const valorDeCelda = (fila, { ruta }) => ruta.reduce((valor, llave) => valor?.[llave], fila)

/**
 * Los totales generales que manda el servidor: los que corresponden a una columna van en el pie
 * de la tabla (`porColumna`); los demás se muestran aparte con su etiqueta (`aparte`).
 */
export function totalesDelReporte(totales, columnas, { formatos = {}, ...opciones } = {}) {
    if (!totales || typeof totales !== 'object') return { porColumna: null, aparte: [] }
    const porColumna = {}
    for (const columna of columnas) {
        const valor = valorDeCelda(totales, columna)
        if (valor !== undefined && (typeof valor !== 'object' || valor === null)) porColumna[columna.clave] = valor
    }
    const raices = new Set(columnas.map(({ ruta }) => ruta[0]))
    const aparte = Object.entries(totales)
        .filter(([campo, valor]) => !raices.has(campo) && (valor === null || typeof valor !== 'object'))
        .map(([campo, valor]) => {
            const formato = formatos[campo] ?? formatoDeColumna(campo, [valor], opciones)
            // `valor` y `formato` son para la exportación, que guarda el número y no el texto
            return { clave: campo, etiqueta: etiquetaDeCampo(campo), texto: formatearValor(valor, formato), valor, formato }
        })
    return { porColumna: Object.keys(porColumna).length > 0 ? porColumna : null, aparte }
}

// Gráfico

const buscarColumna = (columnas, patrones = [], condicion) => {
    for (const patron of patrones) {
        const columna = columnas.find((candidata) => condicion(candidata) && patron.test(candidata.clave))
        if (columna) return columna
    }
    return null
}

/**
 * Lo que necesita ReportChart: la etiqueta de cada fila, una o más series numéricas y su formato.
 * @returns null si el reporte no lleva gráfico o las filas no traen con qué dibujarlo
 */
export function datosDelGrafico(filas, columnas, grafico) {
    if (!grafico || filas.length === 0) return null
    const numerica = (columna) => esFormatoNumerico(columna.formato)

    const etiqueta = buscarColumna(columnas, grafico.etiqueta, (columna) => !numerica(columna))
        ?? columnas.find((columna) => !numerica(columna))
    let series = (grafico.series ?? [])
        .map((patron) => buscarColumna(columnas, [patron], numerica))
        .filter((columna, indice, todas) => columna && todas.indexOf(columna) === indice)
    // El pastel muestra una sola medida
    if (grafico.tipo === 'pastel') series = series.slice(0, 1)
    if (series.length === 0) {
        const primera = columnas.find(({ formato }) => formato === 'moneda') ?? columnas.find(numerica)
        if (primera) series = [primera]
    }
    if (!etiqueta || series.length === 0) return null

    const visibles = grafico.maximo ? filas.slice(0, grafico.maximo) : filas
    return {
        tipo: grafico.tipo,
        titulo: grafico.titulo,
        nota: visibles.length < filas.length ? `Se muestran los primeros ${visibles.length} de ${filas.length}.` : null,
        etiquetas: visibles.map((fila) => formatearValor(valorDeCelda(fila, etiqueta), etiqueta.formato)),
        // Con formatos distintos (un monto y un conteo) no comparten eje: se grafica solo el primero
        series: series
            .filter(({ formato }) => formato === series[0].formato)
            .map((columna) => ({ nombre: columna.etiqueta, valores: visibles.map((fila) => aNumero(valorDeCelda(fila, columna)) ?? 0) })),
        formato: series[0].formato,
    }
}
