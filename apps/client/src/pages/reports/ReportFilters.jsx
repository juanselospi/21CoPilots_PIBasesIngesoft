import { useState } from 'react'
import DateField from '../../components/date-field/DateField.jsx'
import Select from '../../components/select/Select.jsx'
import { useFamilias } from '../../hooks/useFamilias.js'
import { AGRUPACIONES, CANALES_DE_REPORTE, TOP_MAXIMO, filtroDe, validarFiltrosDeReporte } from '../../utils/reportes.js'

const idError = (campo) => `report-filter-${campo}-error`

function FamilySelect({ value, onChange, ...props }) {
    const familias = useFamilias()
    const options = [
        { value: '', label: familias.cargando ? 'Cargando familias…' : 'Todas las familias' },
        ...(familias.datos ?? []).map(({ nombre }) => ({ value: nombre, label: nombre })),
    ]
    return <Select className='products-sort' value={value} onChange={onChange} options={options} {...props} />
}

// Filtros de un reporte: el período siempre y, además, los que el servidor dice que acepta.
// Se editan aquí y se aplican al presionar «Ver reporte», así escribir un correo no pide el reporte
// letra por letra. El padre le cambia la `key` cuando cambia la URL para que arranque con esos valores.
function ReportFilters({ reporte, valores, onSubmit }) {
    const [borrador, setBorrador] = useState(valores)
    const [errores, setErrores] = useState({})
    const [enviado, setEnviado] = useState(false)

    const cambiar = (campo, valor) => {
        const siguiente = { ...borrador, [campo]: valor }
        setBorrador(siguiente)
        // Después del primer intento el error se quita en cuanto se corrige
        if (enviado) setErrores(validarFiltrosDeReporte(siguiente, reporte.filtros))
    }

    const enviar = (event) => {
        event.preventDefault()
        setEnviado(true)
        const problemas = validarFiltrosDeReporte(borrador, reporte.filtros)
        setErrores(problemas)
        const primero = Object.keys(problemas)[0]
        if (primero) {
            event.currentTarget.querySelector(`[name='${primero}']`)?.focus()
            return
        }
        onSubmit(borrador)
    }

    const conFiltros = reporte.filtros.some((filtro) => borrador[filtro])
    const limpiar = () => {
        const limpio = { desde: borrador.desde, hasta: borrador.hasta, ...Object.fromEntries(reporte.filtros.map((filtro) => [filtro, ''])) }
        setBorrador(limpio)
        setErrores({})
        onSubmit(limpio)
    }

    const atributos = (campo) => ({
        name: campo,
        'aria-invalid': errores[campo] ? 'true' : undefined,
        'aria-describedby': errores[campo] ? idError(campo) : undefined,
    })
    const error = (campo) => errores[campo] && <span id={idError(campo)} className='reports-filter-error'>{errores[campo]}</span>

    const control = (filtro) => {
        const { etiqueta, control: tipo, tipo: tipoDeEntrada = 'text', placeholder } = filtroDe(filtro)
        const valor = borrador[filtro] ?? ''
        if (tipo === 'familia') {
            return <FamilySelect value={valor} onChange={(siguiente) => cambiar(filtro, siguiente)} {...atributos(filtro)} />
        }
        if (tipo === 'canal') {
            return (
                <Select
                    className='products-sort'
                    value={valor}
                    onChange={(siguiente) => cambiar(filtro, siguiente)}
                    options={[{ value: '', label: 'Todos los canales' }, ...CANALES_DE_REPORTE]}
                    {...atributos(filtro)}
                />
            )
        }
        if (tipo === 'agrupacion') {
            return (
                <Select
                    className='products-sort'
                    value={valor || 'dia'}
                    onChange={(siguiente) => cambiar(filtro, siguiente)}
                    options={AGRUPACIONES}
                    {...atributos(filtro)}
                />
            )
        }
        return (
            <input
                className='control products-sort'
                type={tipo === 'numero' ? 'number' : tipoDeEntrada}
                inputMode={tipo === 'numero' ? 'numeric' : undefined}
                min={tipo === 'numero' ? 1 : undefined}
                max={tipo === 'numero' ? TOP_MAXIMO : undefined}
                autoComplete='off'
                placeholder={placeholder}
                aria-label={etiqueta}
                value={valor}
                onChange={(event) => cambiar(filtro, event.target.value)}
                {...atributos(filtro)}
            />
        )
    }

    return (
        <form className='reports-filters' noValidate onSubmit={enviar} aria-label={`Filtros de ${reporte.titulo}`}>
            {['desde', 'hasta'].map((campo) => (
                <div key={campo} className='reports-filter'>
                    <label>
                        <span>{campo === 'desde' ? 'Desde' : 'Hasta'}</span>
                        <DateField
                            className='products-sort'
                            label={campo === 'desde' ? 'Desde' : 'Hasta'}
                            value={borrador[campo]}
                            onChange={(valor) => cambiar(campo, valor)}
                            {...atributos(campo)}
                        />
                    </label>
                    {error(campo)}
                </div>
            ))}
            {reporte.filtros.map((filtro) => (
                <div key={filtro} className='reports-filter'>
                    <label>
                        <span>{filtroDe(filtro).etiqueta}</span>
                        {control(filtro)}
                    </label>
                    {error(filtro)}
                </div>
            ))}
            <div className='reports-filter-actions'>
                <button type='submit' className='products-button products-button-primary'>Ver reporte</button>
                {conFiltros && <button type='button' className='products-clear-filters' onClick={limpiar}>Limpiar filtros</button>}
            </div>
        </form>
    )
}

export default ReportFilters
