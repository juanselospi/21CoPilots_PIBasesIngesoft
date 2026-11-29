import { useLayoutEffect, useState } from 'react'
import './ReportChart.css'
import { formatearEje, formatearValor } from '../../utils/reportes.js'

// Gráfico de los reportes del panel: barras, barras horizontales, líneas o pastel.
// Se dibuja en SVG al ancho de su caja (la mide con ResizeObserver), así en el celular la letra
// no se encoge como pasaría al escalar un viewBox. Los colores son --grafico-1 a --grafico-6 de
// tokens.css, en orden fijo; los datos completos siempre están también en la tabla del reporte.
//
// `etiquetas`: el nombre de cada punto (familia, cliente, día…).
// `series`: [{ nombre, valores }], un valor por etiqueta. El pastel usa solo la primera.
// `formato`: el de utils/reportes.js ('moneda', 'porcentaje', 'entero'…), para ejes y tooltip.

const MAXIMO_DE_COLORES = 6
const color = (indice) => `var(--grafico-${(indice % MAXIMO_DE_COLORES) + 1})`

// Ancho aproximado de un texto de 12px, para reservar el espacio de las etiquetas
const LETRA = 7
const anchoDeTexto = (texto) => String(texto).length * LETRA
const recortar = (texto, ancho) => {
    const caben = Math.max(3, Math.floor(ancho / LETRA))
    return texto.length > caben ? `${texto.slice(0, caben - 1)}…` : texto
}

// Ref de callback: mide la caja en cuanto aparece y cada vez que cambia de ancho
function useAncho() {
    const [caja, setCaja] = useState(null)
    const [ancho, setAncho] = useState(0)
    useLayoutEffect(() => {
        if (!caja) return
        // Al empezar a observar avisa el ancho inicial
        const observador = new ResizeObserver(([entrada]) => setAncho(Math.floor(entrada.contentRect.width)))
        observador.observe(caja)
        return () => observador.disconnect()
    }, [caja])
    return [setCaja, ancho]
}

// Marcas del eje en números redondos (0, 250, 500…), siempre con el cero dentro
function escala(valores, marcas = 5) {
    let minimo = Math.min(0, ...valores)
    let maximo = Math.max(0, ...valores)
    if (minimo === maximo) maximo = 1
    const crudo = (maximo - minimo) / marcas
    const potencia = 10 ** Math.floor(Math.log10(crudo))
    const paso = [1, 2, 2.5, 5, 10].map((factor) => factor * potencia).find((candidato) => candidato >= crudo)
    minimo = Math.floor(minimo / paso) * paso
    maximo = Math.ceil(maximo / paso) * paso
    const ticks = []
    for (let valor = minimo; valor <= maximo + paso / 2; valor += paso) ticks.push(Number(valor.toFixed(10)))
    return { minimo, maximo, ticks }
}

// Barra con la punta redondeada (4px) y la base recta; crece hacia arriba o, si es negativa, hacia abajo
function barraVertical(x, base, punta, grosor) {
    const radio = Math.min(4, grosor / 2, Math.abs(base - punta))
    const s = punta <= base ? 1 : -1
    return `M${x},${base} V${punta + s * radio} Q${x},${punta} ${x + radio},${punta} H${x + grosor - radio} `
        + `Q${x + grosor},${punta} ${x + grosor},${punta + s * radio} V${base} Z`
}

function barraHorizontal(y, base, punta, grosor) {
    const radio = Math.min(4, grosor / 2, Math.abs(punta - base))
    const s = punta >= base ? 1 : -1
    return `M${base},${y} H${punta - s * radio} Q${punta},${y} ${punta},${y + radio} V${y + grosor - radio} `
        + `Q${punta},${y + grosor} ${punta - s * radio},${y + grosor} H${base} Z`
}

// Lo que muestra el tooltip de un punto: su etiqueta y el valor de cada serie
const detalleDelPunto = (etiquetas, series, formato, indice) => ({
    titulo: etiquetas[indice],
    filas: series.map((serie, numero) => ({ nombre: serie.nombre, color: color(numero), texto: formatearValor(serie.valores[indice], formato) })),
})

function Ejes({ ticks, y, izquierda, derecha, formato }) {
    const escala = Math.max(...ticks.map(Math.abs))
    return (
        <g className='report-chart-grid'>
            {ticks.map((tick) => (
                <g key={tick}>
                    <line x1={izquierda} x2={derecha} y1={y(tick)} y2={y(tick)} className={tick === 0 ? 'report-chart-baseline' : undefined} />
                    <text x={izquierda - 8} y={y(tick)} dy='0.32em' textAnchor='end'>{formatearEje(tick, formato, escala)}</text>
                </g>
            ))}
        </g>
    )
}

function Barras({ ancho, etiquetas, series, formato, mostrar }) {
    const alto = 280
    const { minimo, maximo, ticks } = escala(series.flatMap(({ valores }) => valores))
    const tope = Math.max(...ticks.map(Math.abs))
    const izquierda = Math.max(...ticks.map((tick) => anchoDeTexto(formatearEje(tick, formato, tope)))) + 12
    const arriba = 20
    const abajo = 36
    const derecha = ancho - 8
    const banda = (derecha - izquierda) / etiquetas.length
    const huecos = (series.length - 1) * 2
    const grosor = Math.max(2, Math.min(24, (banda * 0.7 - huecos) / series.length))
    const grupo = grosor * series.length + huecos
    const y = (valor) => arriba + ((maximo - valor) / (maximo - minimo)) * (alto - arriba - abajo)
    // Etiquetas del eje de abajo: se saltan algunas si no caben todas
    const salto = Math.ceil(etiquetas.length / Math.max(1, Math.floor((derecha - izquierda) / 72)))
    const conValores = series.length === 1 && etiquetas.length <= 12 && banda >= 44

    return (
        <svg width={ancho} height={alto} aria-hidden='true'>
            <Ejes ticks={ticks} y={y} izquierda={izquierda} derecha={derecha} formato={formato} />
            {etiquetas.map((etiqueta, indice) => {
                const centro = izquierda + banda * (indice + 0.5)
                return (
                    <g key={indice}>
                        {series.map((serie, numero) => {
                            const valor = serie.valores[indice]
                            const x = centro - grupo / 2 + numero * (grosor + 2)
                            return <path key={numero} d={barraVertical(x, y(0), y(valor), grosor)} fill={color(numero)} />
                        })}
                        {conValores && (
                            <text x={centro} y={series[0].valores[indice] < 0 ? y(series[0].valores[indice]) + 14 : y(series[0].valores[indice]) - 6} textAnchor='middle' className='report-chart-value'>
                                {formatearEje(series[0].valores[indice], formato, tope)}
                            </text>
                        )}
                        {indice % salto === 0 && (
                            <text x={centro} y={alto - abajo + 18} textAnchor='middle'>{recortar(etiqueta, banda * salto - 8)}</text>
                        )}
                        <rect
                            className='report-chart-hit'
                            x={centro - banda / 2}
                            y={arriba}
                            width={banda}
                            height={alto - arriba - abajo}
                            // Fijo sobre la barra más alta del grupo, no sigue al cursor
                            onPointerEnter={() => mostrar({ fijo: true, x: centro, y: y(Math.max(0, ...series.map(({ valores }) => valores[indice]))), ...detalleDelPunto(etiquetas, series, formato, indice) })}
                        />
                    </g>
                )
            })}
        </svg>
    )
}

function BarrasHorizontales({ ancho, etiquetas, series, formato, mostrar }) {
    const fila = series.length > 1 ? 16 + 14 * series.length : 36
    const grosor = Math.min(20, (fila - 12 - (series.length - 1) * 2) / series.length)
    const alto = etiquetas.length * fila + 8
    const izquierda = Math.min(ancho * 0.4, Math.max(...etiquetas.map(anchoDeTexto)) + 12)
    const textos = series.flatMap(({ valores }) => valores.map((valor) => formatearValor(valor, formato)))
    const derecha = ancho - Math.max(...textos.map(anchoDeTexto)) - 12
    const valores = series.flatMap((serie) => serie.valores)
    const minimo = Math.min(0, ...valores)
    const maximo = Math.max(0, ...valores) || 1
    const x = (valor) => izquierda + ((valor - minimo) / (maximo - minimo)) * (derecha - izquierda)

    return (
        <svg width={ancho} height={alto} aria-hidden='true'>
            <line className='report-chart-baseline' x1={x(0)} x2={x(0)} y1={4} y2={alto - 4} />
            {etiquetas.map((etiqueta, indice) => {
                const arriba = 4 + indice * fila
                const inicio = arriba + (fila - (grosor * series.length + (series.length - 1) * 2)) / 2
                return (
                    <g key={indice}>
                        <text x={izquierda - 8} y={arriba + fila / 2} dy='0.32em' textAnchor='end'>{recortar(etiqueta, izquierda - 12)}</text>
                        {series.map((serie, numero) => {
                            const valor = serie.valores[indice]
                            const y = inicio + numero * (grosor + 2)
                            return (
                                <g key={numero}>
                                    <path d={barraHorizontal(y, x(0), x(valor), grosor)} fill={color(numero)} />
                                    <text x={valor < 0 ? x(0) + 6 : x(valor) + 6} y={y + grosor / 2} dy='0.32em' className='report-chart-value'>
                                        {formatearValor(valor, formato)}
                                    </text>
                                </g>
                            )
                        })}
                        <rect
                            className='report-chart-hit'
                            x={0}
                            y={arriba}
                            width={ancho}
                            height={fila}
                            onPointerEnter={() => mostrar({ x: x(Math.max(0, ...series.map((serie) => serie.valores[indice]))), y: arriba + 4, ...detalleDelPunto(etiquetas, series, formato, indice) })}
                        />
                    </g>
                )
            })}
        </svg>
    )
}

function Lineas({ ancho, etiquetas, series, formato, mostrar }) {
    const alto = 280
    const [activo, setActivo] = useState(null)
    const { minimo, maximo, ticks } = escala(series.flatMap(({ valores }) => valores))
    const tope = Math.max(...ticks.map(Math.abs))
    const izquierda = Math.max(...ticks.map((tick) => anchoDeTexto(formatearEje(tick, formato, tope)))) + 12
    const arriba = 24
    const abajo = 36
    const derecha = ancho - 16
    const paso = etiquetas.length > 1 ? (derecha - izquierda) / (etiquetas.length - 1) : 0
    const x = (indice) => (etiquetas.length > 1 ? izquierda + indice * paso : (izquierda + derecha) / 2)
    const y = (valor) => arriba + ((maximo - valor) / (maximo - minimo)) * (alto - arriba - abajo)
    const ultimo = etiquetas.length - 1

    // Siempre la primera y la última; en medio, las que quepan
    const cuantas = Math.max(2, Math.floor((derecha - izquierda) / 96))
    const cada = Math.max(1, Math.ceil(ultimo / (cuantas - 1)))
    const visibles = etiquetas.map((_, indice) => indice).filter((indice) => indice === ultimo || (indice % cada === 0 && ultimo - indice >= cada / 2))

    // El punto más cercano al puntero o al dedo
    const mover = (evento) => {
        const { left } = evento.currentTarget.ownerSVGElement.getBoundingClientRect()
        const indice = paso ? Math.min(ultimo, Math.max(0, Math.round((evento.clientX - left - izquierda) / paso))) : 0
        if (indice === activo) return
        setActivo(indice)
        mostrar({ x: x(indice), y: y(Math.max(...series.map(({ valores }) => valores[indice]))), ...detalleDelPunto(etiquetas, series, formato, indice) })
    }

    const linea = (valores) => valores.map((valor, indice) => `${indice === 0 ? 'M' : 'L'}${x(indice)},${y(valor)}`).join(' ')

    return (
        <svg width={ancho} height={alto} aria-hidden='true'>
            <Ejes ticks={ticks} y={y} izquierda={izquierda} derecha={derecha} formato={formato} />
            {visibles.map((indice) => (
                <text
                    key={indice}
                    x={x(indice)}
                    y={alto - abajo + 18}
                    textAnchor={etiquetas.length > 1 && indice === 0 ? 'start' : etiquetas.length > 1 && indice === ultimo ? 'end' : 'middle'}
                >
                    {recortar(etiquetas[indice], Math.min(cada * paso, 120) - 8 || 120)}
                </text>
            ))}
            {series.length === 1 && etiquetas.length > 1 && (
                <path className='report-chart-area' d={`${linea(series[0].valores)} L${x(ultimo)},${y(0)} L${x(0)},${y(0)} Z`} fill={color(0)} />
            )}
            {series.map((serie, numero) => (
                <g key={numero}>
                    <path className='report-chart-line' d={linea(serie.valores)} stroke={color(numero)} />
                    {/* Un solo punto no traza línea: se marca */}
                    {(etiquetas.length === 1 || activo === null) && (
                        <circle className='report-chart-dot' cx={x(ultimo)} cy={y(serie.valores[ultimo])} r={4} fill={color(numero)} />
                    )}
                </g>
            ))}
            {series.length === 1 && activo === null && (
                <text x={x(ultimo) - 8} y={y(series[0].valores[ultimo]) - 10} textAnchor='end' className='report-chart-value'>
                    {formatearEje(series[0].valores[ultimo], formato, tope)}
                </text>
            )}
            {activo !== null && (
                <g>
                    <line className='report-chart-crosshair' x1={x(activo)} x2={x(activo)} y1={arriba} y2={alto - abajo} />
                    {series.map((serie, numero) => (
                        <circle key={numero} className='report-chart-dot' cx={x(activo)} cy={y(serie.valores[activo])} r={5} fill={color(numero)} />
                    ))}
                </g>
            )}
            <rect
                className='report-chart-hit'
                x={izquierda - paso / 2}
                y={arriba}
                width={derecha - izquierda + paso}
                height={alto - arriba - abajo}
                onPointerMove={mover}
                onPointerDown={mover}
                onPointerLeave={() => {
                    setActivo(null)
                    mostrar(null)
                }}
            />
        </svg>
    )
}

// Más de seis porciones no se distinguen: de la sexta en adelante se juntan en «Otros»
function porciones(etiquetas, valores) {
    const positivas = etiquetas.map((etiqueta, indice) => ({ etiqueta, valor: valores[indice] })).filter(({ valor }) => valor > 0)
    if (positivas.length <= MAXIMO_DE_COLORES) return positivas
    const resto = positivas.slice(MAXIMO_DE_COLORES - 1)
    return [
        ...positivas.slice(0, MAXIMO_DE_COLORES - 1),
        { etiqueta: `Otros (${resto.length})`, valor: resto.reduce((suma, { valor }) => suma + valor, 0) },
    ]
}

// Dónde empieza y termina la porción `indice`, desde las 12 en punto y en el sentido del reloj
function angulosDe(partes, total, indice) {
    const antes = partes.slice(0, indice).reduce((suma, { valor }) => suma + valor, 0)
    const vuelta = (valor) => -Math.PI / 2 + (valor / total) * Math.PI * 2
    return [vuelta(antes), vuelta(antes + partes[indice].valor)]
}

const PORCENTAJE = new Intl.NumberFormat('es-CR', { style: 'percent', maximumFractionDigits: 1 })

function Pastel({ ancho, etiquetas, series, formato, mostrar }) {
    const partes = porciones(etiquetas, series[0].valores)
    const total = partes.reduce((suma, { valor }) => suma + valor, 0)
    if (total === 0) return <p className='report-chart-empty'>No hay montos positivos que graficar.</p>

    const lado = Math.min(240, ancho)
    const radio = lado / 2 - 2
    const centro = lado / 2

    const arcos = partes.map((parte, indice) => {
        const [inicio, angulo] = angulosDe(partes, total, indice)
        const medio = (inicio + angulo) / 2
        const punto = (a) => `${centro + radio * Math.cos(a)},${centro + radio * Math.sin(a)}`
        const grande = angulo - inicio > Math.PI ? 1 : 0
        return {
            ...parte,
            indice,
            porcentaje: PORCENTAJE.format(parte.valor / total),
            d: `M${centro},${centro} L${punto(inicio)} A${radio},${radio} 0 ${grande} 1 ${punto(angulo)} Z`,
            tooltip: { x: centro + radio * 0.6 * Math.cos(medio), y: centro + radio * 0.6 * Math.sin(medio) },
        }
    })

    const mostrarParte = (arco) => mostrar({
        ...arco.tooltip,
        titulo: arco.etiqueta,
        filas: [{ nombre: series[0].nombre, color: color(arco.indice), texto: `${formatearValor(arco.valor, formato)} (${arco.porcentaje})` }],
    })

    return (
        <div className='report-chart-pie'>
            <svg width={lado} height={lado} aria-hidden='true'>
                {arcos.length === 1 ? (
                    <circle cx={centro} cy={centro} r={radio} fill={color(0)} onPointerEnter={() => mostrarParte(arcos[0])} onPointerLeave={() => mostrar(null)} />
                ) : (
                    // Fuera del círculo no hay tooltip: al salir de una porción se quita
                    arcos.map((arco) => (
                        <path
                            key={arco.indice}
                            className='report-chart-slice'
                            d={arco.d}
                            fill={color(arco.indice)}
                            onPointerEnter={() => mostrarParte(arco)}
                            onPointerLeave={() => mostrar(null)}
                        />
                    ))
                )}
            </svg>
            <ul className='report-chart-legend report-chart-legend-column'>
                {arcos.map((arco) => (
                    <li key={arco.indice}>
                        <span className='report-chart-swatch' style={{ background: color(arco.indice) }} />
                        <span className='report-chart-legend-name'>{arco.etiqueta}</span>
                        <span className='report-chart-legend-value'>{formatearValor(arco.valor, formato)} · {arco.porcentaje}</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

const FORMAS = { barras: Barras, 'barras-horizontales': BarrasHorizontales, lineas: Lineas, pastel: Pastel }

// Texto para el lector de pantalla: los primeros puntos; el resto está en la tabla
function resumen(titulo, etiquetas, series, formato) {
    const puntos = etiquetas.slice(0, 12).map((etiqueta, indice) => (
        `${etiqueta}: ${series.map((serie) => `${series.length > 1 ? `${serie.nombre} ` : ''}${formatearValor(serie.valores[indice], formato)}`).join(', ')}`
    ))
    const mas = etiquetas.length > 12 ? ` y ${etiquetas.length - 12} más` : ''
    return `${titulo}. ${puntos.join('; ')}${mas}. Los datos completos están en la tabla del reporte.`
}

// Separación entre el cursor y el tooltip
const DISTANCIA = 14

// El tooltip va arriba a la derecha del cursor; si no cabe, se voltea a la izquierda o hacia abajo.
// Las barras verticales lo piden `fijo`: centrado sobre la barra, sin seguir al cursor.
function posicionDelTooltip({ x, y }, ancho, fijo) {
    if (fijo) {
        return { left: Math.min(Math.max(x, 90), ancho - 90), top: y, transform: 'translate(-50%, calc(-100% - 8px))' }
    }
    const izquierda = x > ancho - 240
    const abajo = y < 90
    return {
        left: x + (izquierda ? -DISTANCIA : DISTANCIA),
        top: y + (abajo ? DISTANCIA : -DISTANCIA),
        transform: `translate(${izquierda ? '-100%' : '0'}, ${abajo ? '0' : '-100%'})`,
    }
}

function ReportChart({ tipo = 'barras', titulo, nota, etiquetas, series: todas, formato = 'numero' }) {
    const [medir, ancho] = useAncho()
    const [tooltip, setTooltip] = useState(null)
    // Dónde está el cursor (o el dedo) dentro del gráfico; el tooltip lo sigue
    const [puntero, setPuntero] = useState(null)
    const series = todas.slice(0, MAXIMO_DE_COLORES)
    const Forma = FORMAS[tipo] ?? Barras

    if (etiquetas.length === 0 || series.length === 0) return null

    const seguir = (evento) => {
        const caja = evento.currentTarget.getBoundingClientRect()
        setPuntero({ x: evento.clientX - caja.left, y: evento.clientY - caja.top })
    }
    const ocultar = () => {
        setTooltip(null)
        setPuntero(null)
    }

    return (
        <figure className='report-chart'>
            <figcaption className='report-chart-title'>{titulo}</figcaption>
            {series.length > 1 && tipo !== 'pastel' && (
                <ul className='report-chart-legend'>
                    {series.map((serie, numero) => (
                        <li key={serie.nombre}>
                            <span className='report-chart-swatch' style={{ background: color(numero) }} />
                            <span className='report-chart-legend-name'>{serie.nombre}</span>
                        </li>
                    ))}
                </ul>
            )}
            <div
                ref={medir}
                className='report-chart-plot'
                role='img'
                aria-label={resumen(titulo, etiquetas, series, formato)}
                onPointerMove={seguir}
                onPointerDown={seguir}
                onPointerLeave={ocultar}
            >
                {ancho > 0 && <Forma ancho={ancho} etiquetas={etiquetas} series={series} formato={formato} mostrar={setTooltip} />}
                {tooltip && (
                    <div
                        className='report-chart-tooltip'
                        aria-hidden='true'
                        // Sin cursor todavía (un toque sin mover), junto a la marca
                        style={posicionDelTooltip(tooltip.fijo ? tooltip : (puntero ?? tooltip), ancho, tooltip.fijo)}
                    >
                        <strong>{tooltip.titulo}</strong>
                        {tooltip.filas.map((fila) => (
                            <span key={fila.nombre} className='report-chart-tooltip-row'>
                                <span className='report-chart-swatch' style={{ background: fila.color }} />
                                {tooltip.filas.length > 1 && <span>{fila.nombre}</span>}
                                <span className='report-chart-tooltip-value'>{fila.texto}</span>
                            </span>
                        ))}
                    </div>
                )}
            </div>
            {nota && <p className='report-chart-note'>{nota}</p>}
        </figure>
    )
}

export default ReportChart
