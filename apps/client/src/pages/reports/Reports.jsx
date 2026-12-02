import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChartColumn, ChartBar, ChartLine, ChartPie, ChevronLeft, Table2 } from 'lucide-react'
// Mismo aspecto que la página de productos
import '../products/Products.css'
import './Reports.css'
import ReportChart from '../../components/report-chart/ReportChart.jsx'
import ReportFilters from './ReportFilters.jsx'
import ReportTable from './ReportTable.jsx'
import ReportExport from './ReportExport.jsx'
import { useMenuDeReportes, useReporte } from '../../hooks/useReportes.js'
import { hoy } from '../../utils/calendario.js'
import { tablaParaExportar } from '../../utils/exportarReporte.js'
import {
    columnasDelReporte, consultaDelReporte, datosDelGrafico, leerConsultaDeReportes, parametrosAlCambiarDeReporte,
    parametrosParaAbrir, periodoComoTexto, periodoPorDefecto, presentacionDe, presentacionParaFilas, totalesDelReporte,
} from '../../utils/reportes.js'

const iconoPorGrafico = { barras: ChartColumn, 'barras-horizontales': ChartBar, lineas: ChartLine, pastel: ChartPie }

// Gráfico, tabla y totales de un reporte ya generado
function ReportResult({ reporte, respuesta, searchParams }) {
    const { datos: filas, meta } = respuesta
    const presentacion = presentacionParaFilas(presentacionDe(reporte.clave), filas)
    const opciones = {
        formatoNumerico: presentacion.formatoNumerico,
        formatos: presentacion.formatos,
        primeras: presentacion.primeras,
        agrupacion: meta.filtros?.agrupacion,
    }
    const columnas = columnasDelReporte(filas, opciones)
    const grafico = datosDelGrafico(filas, columnas, presentacion.grafico)
    const totales = totalesDelReporte(meta.totales, columnas, opciones)
    const { porColumna, aparte } = totales
    const conMontos = columnas.some(({ formato }) => formato === 'moneda')
    const titulo = meta.titulo ?? reporte.titulo
    // El archivo sale de las mismas columnas y totales que la tabla
    const crearTabla = () => tablaParaExportar({ titulo, meta, filas, columnas, totales })

    // Abrir una fila (una familia por producto) es filtrar el reporte por su valor
    const { abrir } = presentacion
    const periodo = { desde: meta.desde, hasta: meta.hasta }
    const enlaceParaAbrir = (valor) => parametrosParaAbrir(searchParams, abrir.filtro, valor, periodo).toString()
    const abierta = abrir ? meta.filtros?.[abrir.filtro] : null

    return (
        <>
            {abierta && (
                <div className='reports-opened'>
                    <Link to={{ search: enlaceParaAbrir(null) }}>
                        <ChevronLeft size={16} aria-hidden='true' />
                        {abrir.volver}
                    </Link>
                    <span aria-hidden='true'>/</span>
                    <strong>{abrir.abierta(abierta)}</strong>
                </div>
            )}

            <div className='reports-toolbar'>
                <p className='reports-summary' role='status'>
                    {periodoComoTexto(meta.desde, meta.hasta)}
                    {' · '}
                    {filas.length === 1 ? '1 fila' : `${filas.length} filas`}
                    {conMontos && ` · Montos en dólares (${meta.moneda ?? 'USD'})`}
                </p>
                <ReportExport
                    clave={reporte.clave}
                    periodo={{ desde: meta.desde, hasta: meta.hasta }}
                    crearTabla={crearTabla}
                    columnaFija={presentacion.columnaFija}
                />
            </div>

            {aparte.length > 0 && (
                <dl className='reports-totals' aria-label='Totales generales'>
                    {aparte.map(({ clave, etiqueta, texto }) => (
                        <div key={clave} className='reports-total'>
                            <dt>{etiqueta}</dt>
                            <dd>{texto}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {grafico && <ReportChart key={reporte.clave} {...grafico} />}

            <ReportTable
                titulo={titulo}
                filas={filas}
                columnas={columnas}
                totales={porColumna}
                columnaFija={presentacion.columnaFija}
                abrir={abrir && { columna: abrir.columna, accion: abrir.accion, enlace: enlaceParaAbrir }}
            />
        </>
    )
}

// Lo que se ve del reporte abierto según cómo va la consulta
function ReportBody({ reporte, resultado, filtered, searchParams }) {
    if (resultado.cargando) return <p className='products-status' role='status'>Generando el reporte…</p>
    if (resultado.error) {
        return (
            <div className='products-status products-status-error' role='alert'>
                <p>{resultado.error}</p>
                <button type='button' className='products-status-button' onClick={resultado.recargar}>Reintentar</button>
            </div>
        )
    }
    if (!resultado.datos) return null
    if (resultado.datos.datos.length === 0) {
        return (
            <section className='products-empty' role='status'>
                <h2>No hay datos para mostrar</h2>
                <p>{resultado.datos.meta?.mensaje ?? 'No hay datos para el período y los filtros elegidos.'}</p>
                <p>Pruebe con otro período{filtered ? ' u otros filtros' : ''}.</p>
            </section>
        )
    }
    return <ReportResult reporte={reporte} respuesta={resultado.datos} searchParams={searchParams} />
}

// Pantalla «Reportes» del panel (HU-18 a HU-26): el menú de reportes que ofrece el servidor y,
// del que está abierto, sus filtros, el gráfico (los que lo llevan) y la tabla con sus totales.
// El reporte y los filtros viven en la URL (?reporte=ventas-por-familia&desde=…), así un enlace
// abre el mismo reporte. Sin período en la URL se usa el del mes en curso.
function Reports() {
    const menu = useMenuDeReportes()
    const reportes = menu.datos ?? []
    const [searchParams, setSearchParams] = useSearchParams()
    const { reporte, valores: deLaUrl } = leerConsultaDeReportes(searchParams, reportes)
    const valores = deLaUrl.desde && deLaUrl.hasta ? deLaUrl : { ...deLaUrl, ...periodoPorDefecto(hoy()) }
    const consulta = reporte ? consultaDelReporte(valores, reporte.filtros) : null
    const resultado = useReporte(reporte?.clave, consulta)
    const presentacion = reporte ? presentacionDe(reporte.clave) : {}

    const aplicar = (nuevos) => setSearchParams(new URLSearchParams({ reporte: reporte.clave, ...consultaDelReporte(nuevos, reporte.filtros) }))
    const filtered = Boolean(reporte?.filtros.some((filtro) => valores[filtro]))
    // En el celular el menú es una fila que se desliza: el reporte abierto queda a la vista
    const showCurrent = useCallback((link) => link?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }), [])

    return (
        <main className='products reports'>
            <section className='products-header'>
                <div>
                    <h1>Reportes</h1>
                    <p className='reports-lead'>Ventas, márgenes, inventario y pedidos de un período, en tabla y en gráfico.</p>
                </div>
            </section>

            {menu.cargando ? (
                <p className='products-status' role='status'>Cargando reportes…</p>
            ) : menu.error ? (
                <div className='products-status products-status-error' role='alert'>
                    <p>{menu.error}</p>
                    <button type='button' className='products-status-button' onClick={menu.recargar}>Reintentar</button>
                </div>
            ) : reportes.length === 0 ? (
                <section className='products-empty'>
                    <h2>Todavía no hay reportes</h2>
                    <p>Aquí aparecerán en cuanto el servidor ofrezca el primero.</p>
                </section>
            ) : (
                <div className='reports-layout'>
                    <nav className='reports-menu' aria-label='Reportes disponibles'>
                        <ul>
                            {reportes.map((opcion) => {
                                const Icon = iconoPorGrafico[presentacionDe(opcion.clave).grafico?.tipo] ?? Table2
                                return (
                                    <li key={opcion.clave}>
                                        <Link
                                            to={{ search: parametrosAlCambiarDeReporte(searchParams, opcion, hoy()).toString() }}
                                            aria-current={opcion.clave === reporte?.clave ? 'page' : undefined}
                                            ref={opcion.clave === reporte?.clave ? showCurrent : undefined}
                                        >
                                            <Icon size={16} aria-hidden='true' />
                                            <span>{opcion.titulo}</span>
                                        </Link>
                                    </li>
                                )
                            })}
                        </ul>
                    </nav>

                    <section className='reports-content' aria-labelledby={reporte ? 'reports-title' : undefined}>
                        {reporte ? (
                            <>
                                <div className='reports-heading'>
                                    <div>
                                        <h2 id='reports-title'>{reporte.titulo}</h2>
                                        {presentacion.descripcion && <p>{presentacion.descripcion}</p>}
                                    </div>
                                </div>

                                <ReportFilters key={`${reporte.clave}?${searchParams}`} reporte={reporte} valores={valores} onSubmit={aplicar} />

                                <ReportBody reporte={reporte} resultado={resultado} filtered={filtered} searchParams={searchParams} />
                            </>
                        ) : (
                            <section className='products-empty'>
                                <h2>Elija un reporte</h2>
                                <p>Escoja uno de la lista para ver sus datos del mes en curso; después puede cambiar el período y los filtros.</p>
                            </section>
                        )}
                    </section>
                </div>
            )}
        </main>
    )
}

export default Reports
