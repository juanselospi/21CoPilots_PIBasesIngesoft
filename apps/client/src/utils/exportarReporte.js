// Exportar un reporte a CSV y a Excel (RF-48) con lo mismo que muestra la pantalla: el período y
// los filtros arriba, las mismas columnas en el mismo orden, las filas como llegaron del servidor
// y los totales generales al final. Los montos van como números, no como texto, para que se
// puedan sumar en la hoja de cálculo.

import { AGRUPACIONES, aNumero, esFormatoNumerico, filtroDe, formatearValor, periodoComoTexto, valorDeCelda } from './reportes.js'

const FECHA = /^\d{4}-\d{2}-\d{2}$/
const dosDigitos = (numero) => String(numero).padStart(2, '0')

// «2026-11-03T20:15:00Z» -> «2026-11-03 14:15», en la hora local, igual que la tabla
function fechaHoraLocal(valor) {
    const fecha = new Date(valor)
    if (Number.isNaN(fecha.getTime())) return String(valor)
    const dia = `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`
    return `${dia} ${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`
}

/**
 * Una celda del archivo. Los números quedan como números, las fechas como «AAAA-MM-DD» (y la
 * hora como «AAAA-MM-DD HH:mm») y todo lo demás como el texto que se ve en la tabla.
 * @returns `{ valor, formato }`, con `valor` en null si la celda está vacía
 */
export function celdaParaExportar(valor, formato = 'texto') {
    if (valor === null || valor === undefined || valor === '') return { valor: null, formato }
    if (esFormatoNumerico(formato)) {
        const numero = aNumero(valor)
        return Number.isFinite(numero) ? { valor: numero, formato } : { valor: String(valor), formato: 'texto' }
    }
    if (formato === 'fecha' && FECHA.test(valor)) return { valor, formato }
    if (formato === 'fecha-hora') return { valor: fechaHoraLocal(valor), formato }
    return { valor: formatearValor(valor, formato), formato: 'texto' }
}

// «agrupacion: semana» -> «Agrupar: Por semana»; los filtros sin valor no se aplicaron
function filtrosComoTexto(filtros = {}) {
    return Object.entries(filtros)
        .filter(([, valor]) => valor !== null && valor !== undefined && valor !== '')
        .map(([nombre, valor]) => {
            const texto = nombre === 'agrupacion' ? AGRUPACIONES.find(({ value }) => value === valor)?.label ?? valor : valor
            return `${filtroDe(nombre).etiqueta}: ${texto}`
        })
}

/**
 * Lo que va en el archivo, sin importar si es CSV o Excel.
 * @param titulo el del reporte
 * @param meta la de la respuesta del servidor (período, filtros y moneda)
 * @param columnas y `totales` los mismos que usa la tabla (columnasDelReporte y totalesDelReporte)
 * @returns `{ titulo, encabezado, columnas, filas, total, aparte }`: `encabezado` son las líneas
 *   de arriba, `filas` y `total` son listas de celdas y `aparte` los totales sin columna
 */
export function tablaParaExportar({ titulo, meta, filas, columnas, totales = {}, ahora = new Date() }) {
    const { porColumna = null, aparte = [] } = totales
    const conMontos = columnas.some(({ formato }) => formato === 'moneda')
    const generado = `${dosDigitos(ahora.getDate())}/${dosDigitos(ahora.getMonth() + 1)}/${ahora.getFullYear()} `
        + `${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}`

    const encabezado = [
        titulo,
        `Período: ${periodoComoTexto(meta.desde, meta.hasta).replace(/^[DE]/, (letra) => letra.toLowerCase())}`,
        ...filtrosComoTexto(meta.filtros),
        ...(conMontos ? [`Montos en dólares (${meta.moneda ?? 'USD'})`] : []),
        `Generado el ${generado}`,
    ]

    // Igual que el pie de la tabla: si la primera columna no tiene total, ahí va «Total general»
    let total = null
    if (porColumna) {
        total = columnas.map((columna, indice) => {
            if (Object.hasOwn(porColumna, columna.clave)) return celdaParaExportar(porColumna[columna.clave], columna.formato)
            return indice === 0 ? { valor: 'Total general', formato: 'texto' } : { valor: null, formato: columna.formato }
        })
    }

    return {
        titulo,
        encabezado,
        columnas: columnas.map(({ etiqueta, formato }) => ({ etiqueta, formato })),
        filas: filas.map((fila) => columnas.map((columna) => celdaParaExportar(valorDeCelda(fila, columna), columna.formato))),
        total,
        aparte: aparte.map(({ etiqueta, valor, formato }) => ({ etiqueta, celda: celdaParaExportar(valor, formato) })),
    }
}

/** «ventas-por-cliente_2026-11-01_2026-11-30.csv» */
export const nombreDelArchivo = (clave, { desde, hasta }, extension) => `${clave}_${desde}_${hasta}.${extension}`

// CSV

// Un texto que empieza con = + - @ se abriría como fórmula en la hoja de cálculo; un nombre de
// cliente así no debe ejecutarse, por eso se le antepone un apóstrofo
const PARECE_FORMULA = /^[=+\-@\t\r]/

function campoCsv({ valor }) {
    if (valor === null || valor === undefined) return ''
    if (typeof valor === 'number') return String(valor)
    const texto = PARECE_FORMULA.test(valor) ? `'${valor}` : String(valor)
    return /[",\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

const comoTexto = (valor) => ({ valor, formato: 'texto' })

/**
 * El CSV: separado por comas, con punto decimal y en UTF-8 con BOM para que la hoja de cálculo
 * respete las tildes.
 */
export function aCsv(tabla) {
    const lineas = [
        ...tabla.encabezado.map((linea) => [comoTexto(linea)]),
        [],
        tabla.columnas.map(({ etiqueta }) => comoTexto(etiqueta)),
        ...tabla.filas,
        ...(tabla.total ? [tabla.total] : []),
        ...(tabla.aparte.length > 0 ? [[], ...tabla.aparte.map(({ etiqueta, celda }) => [comoTexto(etiqueta), celda])] : []),
    ]
    return `\uFEFF${lineas.map((celdas) => celdas.map(campoCsv).join(',')).join('\r\n')}\r\n`
}

// Excel

const FORMATOS_EXCEL = {
    moneda: '"$"#,##0.00;-"$"#,##0.00',
    porcentaje: '0.00" %"',
    entero: '#,##0',
    numero: '#,##0.00',
    fecha: 'dd/mm/yyyy',
    'fecha-hora': 'dd/mm/yyyy hh:mm',
}

// Excel guarda las fechas sin zona: «2026-11-03 14:15» se escribe tal cual, sin moverla a UTC
function valorExcel({ valor, formato }) {
    if (typeof valor === 'string' && (formato === 'fecha' || formato === 'fecha-hora')) {
        const [dia, hora = '00:00'] = valor.split(' ')
        const [anio, mes, numero] = dia.split('-').map(Number)
        const [horas, minutos] = hora.split(':').map(Number)
        const fecha = new Date(Date.UTC(anio, mes - 1, numero, horas, minutos))
        if (!Number.isNaN(fecha.getTime())) return fecha
    }
    return valor
}

// El nombre de la hoja: máximo 31 caracteres y sin los que Excel no acepta
const nombreDeHoja = (titulo) => String(titulo || 'Reporte').replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Reporte'

const largoVisible = ({ valor, formato }) => {
    if (valor === null || valor === undefined) return 0
    if (formato === 'moneda' && typeof valor === 'number') return formatearValor(valor, 'moneda').length
    if (formato === 'fecha-hora') return 16
    return String(valor).length
}

/**
 * El libro de Excel con una hoja: el encabezado arriba, la tabla con sus formatos de número y
 * fecha, la fila de encabezados fija al desplazarse y un filtro en cada columna.
 * @param ExcelJS la librería, que la pantalla carga solo cuando se exporta
 * @returns los bytes del .xlsx
 */
export async function aExcel(tabla, ExcelJS, { columnaFija = false } = {}) {
    const libro = new ExcelJS.Workbook()
    libro.created = new Date()
    const filaDeEncabezados = tabla.encabezado.length + 2
    const hoja = libro.addWorksheet(nombreDeHoja(tabla.titulo), {
        views: [{ state: 'frozen', ySplit: filaDeEncabezados, xSplit: columnaFija ? 1 : 0 }],
    })

    tabla.encabezado.forEach((linea, indice) => {
        const fila = hoja.addRow([linea])
        if (indice === 0) fila.font = { bold: true, size: 14 }
        else fila.font = { color: { argb: 'FF555555' } }
    })
    hoja.addRow([])

    const encabezados = hoja.addRow(tabla.columnas.map(({ etiqueta }) => etiqueta))
    encabezados.font = { bold: true }
    encabezados.eachCell((celda, numero) => {
        celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF2F7' } }
        celda.border = { bottom: { style: 'thin', color: { argb: 'FF9AA5B1' } } }
        if (esFormatoNumerico(tabla.columnas[numero - 1].formato)) celda.alignment = { horizontal: 'right' }
    })

    const escribir = (celdas) => {
        const fila = hoja.addRow(celdas.map(valorExcel))
        celdas.forEach((celda, indice) => {
            const formato = FORMATOS_EXCEL[celda.formato]
            if (formato && celda.valor !== null) fila.getCell(indice + 1).numFmt = formato
        })
        return fila
    }

    for (const celdas of tabla.filas) escribir(celdas)
    hoja.autoFilter = {
        from: { row: filaDeEncabezados, column: 1 },
        to: { row: filaDeEncabezados + tabla.filas.length, column: tabla.columnas.length },
    }

    if (tabla.total) {
        const fila = escribir(tabla.total)
        fila.font = { bold: true }
        fila.eachCell({ includeEmpty: true }, (celda) => {
            celda.border = { top: { style: 'thin', color: { argb: 'FF9AA5B1' } } }
        })
    }

    if (tabla.aparte.length > 0) {
        hoja.addRow([])
        for (const { etiqueta, celda } of tabla.aparte) {
            escribir([comoTexto(etiqueta), celda]).getCell(1).font = { bold: true }
        }
    }

    // El ancho de cada columna según lo más largo que trae (el encabezado de arriba no cuenta,
    // ese puede ocupar las celdas vecinas)
    tabla.columnas.forEach((columna, indice) => {
        const largos = [
            columna.etiqueta.length,
            ...tabla.filas.map((celdas) => largoVisible(celdas[indice])),
            ...(tabla.total ? [largoVisible(tabla.total[indice])] : []),
            ...(indice === 0 ? tabla.aparte.map(({ etiqueta }) => etiqueta.length) : []),
            ...(indice === 1 ? tabla.aparte.map(({ celda }) => largoVisible(celda)) : []),
        ]
        hoja.getColumn(indice + 1).width = Math.min(Math.max(...largos, 8) + 2, 50)
    })

    return libro.xlsx.writeBuffer()
}
