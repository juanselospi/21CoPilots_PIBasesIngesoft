import { useState } from 'react'
import { useSearchParams } from 'react-router'
import '../../components/product-table/ProductTable.css'
// La paginación, como el historial de Mercancía
import '../merchandise/Merchandise.css'
import DateField from '../../components/date-field/DateField.jsx'
import Pagination from '../../components/pagination/Pagination.jsx'
import Select from '../../components/select/Select.jsx'
import { dateTimeFormat } from '../merchandise/merchandiseFormat.js'
import { useBitacora } from '../../hooks/useBitacora.js'
import {
    CATEGORIAS, EVENTOS, cambioDeFecha, detalleDelValor, eventoEnCategoria, eventosDeCategoria, leerConsultaDeBitacora, nombreDeEntidad,
    usuarioDelFiltro,
} from '../../utils/bitacora.js'
import { conCambios } from '../../utils/pedidosAdmin.js'

const PAGE_SIZE = 25

const categoryOptions = [
    { value: '', label: 'Todas las categorías' },
    ...Object.entries(CATEGORIAS).map(([value, label]) => ({ value, label })),
]

// Con una categoría elegida, solo sus eventos
const eventOptions = (categoria) => [
    { value: '', label: 'Todos los eventos' },
    ...Object.entries(eventosDeCategoria(categoria)).map(([value, label]) => ({ value, label })),
]

// El correo se aplica al presionar Enter o al salir del campo, no letra por letra: el servidor
// busca el correo completo. El padre le cambia la `key` cuando cambia la URL.
function UserFilter({ value, onChange }) {
    const [draft, setDraft] = useState(value)
    const [problem, setProblem] = useState(null)

    const apply = () => {
        const { usuario, problema } = usuarioDelFiltro(draft)
        setProblem(problema)
        if (!problema && usuario !== value) onChange(usuario)
    }

    return (
        <form className='settings-user-filter' noValidate onSubmit={(event) => { event.preventDefault(); apply() }}>
            <label>
                <span>Usuario</span>
                <input
                    type='email'
                    className='control products-sort'
                    placeholder='Correo del usuario'
                    autoComplete='off'
                    value={draft}
                    onChange={(event) => {
                        setDraft(event.target.value)
                        if (problem) setProblem(null)
                    }}
                    onBlur={apply}
                    aria-invalid={problem ? 'true' : undefined}
                    aria-describedby={problem ? 'audit-user-error' : undefined}
                />
            </label>
            {problem && <span id='audit-user-error' className='settings-filter-error'>{problem}</span>}
        </form>
    )
}

// Quién hizo la acción. Un intento con un correo que no tiene cuenta muestra el correo que se escribió.
function UserCell({ record }) {
    if (!record.usuario && record.correoIntentado) {
        return (
            <>
                {record.correoIntentado}
                <span className='settings-secondary'>Sin cuenta</span>
            </>
        )
    }
    if (!record.usuario) return '—'
    return (
        <>
            {record.nombreUsuario ?? record.usuario}
            {record.nombreUsuario && <span className='settings-secondary'>{record.usuario}</span>}
        </>
    )
}

// El valor anterior o nuevo de un registro, campo por campo
function ValueDetail({ value }) {
    const rows = detalleDelValor(value)
    if (rows.length === 0) return '—'
    return (
        <ul className='settings-values'>
            {rows.map(({ etiqueta, texto }) => <li key={etiqueta}><span>{etiqueta}:</span> {texto}</li>)}
        </ul>
    )
}

const DESCRIPTION = 'Quién entró al sistema, cobró, cambió precios, pedidos, existencias o cuentas, y qué valores tenían antes y después.'

// Pestaña «Bitácora» de «Cuentas y bitácora» (RF-52, HU-28): quién hizo qué, con filtros por categoría,
// evento, usuario y fechas. Con `asPage` es la página «Bitácora» del panel del auditor, con su propio h1.
function AuditLog({ asPage = false }) {
    const [searchParams, setSearchParams] = useSearchParams()
    const { categoria, evento, usuario, desde, hasta, pagina } = leerConsultaDeBitacora(searchParams)

    const change = (cambios) => setSearchParams((current) => conCambios(current, cambios), { replace: true })

    const bitacora = useBitacora({ categoria, evento, usuario, desde, hasta, limite: PAGE_SIZE, pagina })
    const records = bitacora.datos?.datos ?? []
    const total = bitacora.datos?.meta.total ?? 0
    const filtered = Boolean(categoria || evento || usuario || desde || hasta)
    const clearFilters = () => change({ categoria: '', evento: '', usuario: '', desde: '', hasta: '' })
    // Al cambiar de categoría, el evento elegido se quita si no es de ella
    const changeCategory = (value) => change({ categoria: value, ...(eventoEnCategoria(evento, value) ? {} : { evento: '' }) })

    return (
        <section className='settings-section'>
            {asPage ? (
                <section className='products-header'>
                    <div>
                        <h1>Bitácora</h1>
                        <p className='settings-lead'>{DESCRIPTION}</p>
                    </div>
                </section>
            ) : (
                <div className='settings-section-header'>
                    <div>
                        <h2>Bitácora</h2>
                        <p>{DESCRIPTION}</p>
                    </div>
                </div>
            )}

            <div className='settings-filters'>
                <label>
                    <span>Categoría</span>
                    <Select className='products-sort' value={categoria} onChange={changeCategory} options={categoryOptions} />
                </label>
                <label>
                    <span>Evento</span>
                    <Select className='products-sort' value={evento} onChange={(value) => change({ evento: value })} options={eventOptions(categoria)} />
                </label>
                <UserFilter key={usuario} value={usuario} onChange={(value) => change({ usuario: value })} />
                <label>
                    <span>Desde</span>
                    <DateField
                        className='products-sort'
                        label='Desde'
                        value={desde}
                        onChange={(value) => change(cambioDeFecha({ desde, hasta }, 'desde', value))}
                    />
                </label>
                <label>
                    <span>Hasta</span>
                    <DateField
                        className='products-sort'
                        label='Hasta'
                        value={hasta}
                        onChange={(value) => change(cambioDeFecha({ desde, hasta }, 'hasta', value))}
                    />
                </label>
                {filtered && (
                    <button type='button' className='products-clear-filters' onClick={clearFilters}>Limpiar filtros</button>
                )}
            </div>

            {bitacora.cargando ? (
                <p className='products-status' role='status'>Cargando bitácora…</p>
            ) : bitacora.error ? (
                <div className='products-status products-status-error' role='alert'>
                    <p>{bitacora.error}</p>
                    <button type='button' className='products-status-button' onClick={bitacora.recargar}>
                        Reintentar
                    </button>
                </div>
            ) : records.length === 0 ? (
                filtered || pagina > 0 ? (
                    <section className='products-empty'>
                        <h2>No hay registros que coincidan</h2>
                        <p>Pruebe con otra categoría, otro usuario u otras fechas.</p>
                        <button type='button' className='products-button' onClick={clearFilters}>Limpiar filtros</button>
                    </section>
                ) : (
                    <section className='products-empty'>
                        <h2>Todavía no hay registros</h2>
                        <p>Aquí aparecerá cada cambio en cuanto alguien haga el primero.</p>
                    </section>
                )
            ) : (
                <>
                    <div className='product-table-wrapper'>
                        <table className='product-table'>
                            <thead>
                                <tr>
                                    <th scope='col'>Fecha</th>
                                    <th scope='col'>Usuario</th>
                                    <th scope='col'>Evento</th>
                                    <th scope='col'>Entidad</th>
                                    <th scope='col'>Antes</th>
                                    <th scope='col'>Después</th>
                                </tr>
                            </thead>
                            <tbody>
                                {records.map((record, index) => (
                                    <tr key={`${record.fecha}-${record.usuario ?? record.correoIntentado}-${index}`}>
                                        <td className='settings-nowrap'>{dateTimeFormat.format(new Date(record.fecha))}</td>
                                        <td><UserCell record={record} /></td>
                                        <td>{EVENTOS[record.evento] ?? record.evento}</td>
                                        <td>
                                            {record.entidad ? nombreDeEntidad(record.entidad) : '—'}
                                            {record.entidadId && <span className='settings-secondary settings-id'>{record.entidadId}</span>}
                                        </td>
                                        <td><ValueDetail value={record.valorAnterior} /></td>
                                        <td><ValueDetail value={record.valorNuevo} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        alwaysShow
                        className='merchandise-pagination'
                        label='Páginas de la bitácora'
                        page={pagina}
                        pageCount={Math.ceil(total / PAGE_SIZE)}
                        onChange={(next) => change({ pagina: next })}
                        summary={total === 1 ? '1 registro' : `${total} registros`}
                    />
                </>
            )}
        </section>
    )
}

export default AuditLog
