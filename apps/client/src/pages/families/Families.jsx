import { useRef, useState } from 'react'
import { CircleCheck, EyeOff, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react'
// Mismo aspecto que la página de productos y su vista de tabla
import '../products/Products.css'
import '../../components/product-table/ProductTable.css'
import './Families.css'
import FamilyForm from '../../components/family-form/FamilyForm.jsx'
import ConfirmDialog from '../../components/confirm-dialog/ConfirmDialog.jsx'
import Notice from '../../components/notice/Notice.jsx'
import { actualizarFamilia, crearFamilia, eliminarFamilia } from '../../api/catalogo.js'
import { useFamilias } from '../../hooks/useFamilias.js'
import { familyErrorFields, productCountText, toAdminFamily, toServerFamily } from './toAdminFamily.js'
import ModalPresence from '../../components/modal-presence/ModalPresence.jsx'

// Texto del diálogo de confirmación de cada acción
const dialogByAction = {
    desactivar: (family) => ({
        title: `Desactivar la familia ${family.name}`,
        message: `Sus ${productCountText(family.productCount)} dejan de verse en la tienda hasta que la reactive. No se borra nada.`,
        confirmLabel: 'Desactivar familia',
        busyLabel: 'Desactivando…',
    }),
    reactivar: (family) => ({
        title: `Reactivar la familia ${family.name}`,
        message: `Sus ${productCountText(family.productCount)} vuelven a verse en la tienda si tienen existencias o admiten contrapedido.`,
        confirmLabel: 'Reactivar familia',
        busyLabel: 'Reactivando…',
    }),
    eliminar: (family) => ({
        title: `Eliminar la familia ${family.name}`,
        message: 'Se borra y no se puede recuperar. Solo se puede si no tiene productos; si tiene, desactívela.',
        confirmLabel: 'Eliminar familia',
        busyLabel: 'Eliminando…',
    }),
}

// Aviso que aparece arriba de la tabla después de cada acción
const noticeByAction = {
    desactivar: (name) => `Se desactivó la familia ${name}.`,
    reactivar: (name) => `Se reactivó la familia ${name}.`,
    eliminar: (name) => `Se eliminó la familia ${name}.`,
}

const formatPercent = (value) => `${value} %`

// Pestañas de la tabla: se ven las activas o las desactivadas, nunca mezcladas
const views = [
    { key: 'activas', label: 'Activas', Icon: CircleCheck, matches: (family) => family.active },
    { key: 'desactivadas', label: 'Desactivadas', Icon: PowerOff, matches: (family) => !family.active },
]

// Pantalla «Familias» del panel (HU-16): consultar, agregar, editar, desactivar y eliminar familias.
function Families() {
    const familias = useFamilias()
    const families = familias.datos?.map(toAdminFamily) ?? []
    // Modal abierto: { family: null } para agregar o { family } para editar
    const [form, setForm] = useState(null)
    // Acción esperando confirmación: { action, family }
    const [pending, setPending] = useState(null)
    // Aviso de éxito: { id, text }; cada uno lleva su id para arrancar con su propio tiempo
    const [notice, setNotice] = useState(null)
    const noticeId = useRef(0)
    const showNotice = (text) => setNotice({ id: ++noticeId.current, text })
    // Solo lo quita si sigue siendo el mismo: uno viejo no cierra a uno nuevo
    const closeNotice = (id) => setNotice((current) => (current?.id === id ? null : current))
    const [view, setView] = useState('activas')
    const currentView = views.find(({ key }) => key === view)
    const shown = families.filter(currentView.matches)

    // Guarda la familia, cierra el modal y recarga la tabla.
    // Le devuelve al modal el error si el servidor la rechazó.
    const handleSave = async (values) => {
        try {
            const guardada = form.family
                ? await actualizarFamilia(form.family.name, toServerFamily(values))
                : await crearFamilia(toServerFamily(values))
            setForm(null)
            showNotice(`Se guardó la familia ${guardada.nombre}.`)
            familias.recargar()
            return {}
        } catch (error) {
            return { error: error.message, fields: familyErrorFields(error) }
        }
    }

    // Si falla, el diálogo muestra el mensaje del servidor (por ejemplo, la familia tiene productos)
    const runAction = async () => {
        const { action, family } = pending
        if (action === 'eliminar') await eliminarFamilia(family.name)
        else await actualizarFamilia(family.name, { activa: action === 'reactivar' })
        setPending(null)
        showNotice(noticeByAction[action](family.name))
        familias.recargar()
    }

    const openForm = (family) => {
        setNotice(null)
        setForm({ family })
    }

    const askAction = (action, family) => {
        setNotice(null)
        setPending({ action, family })
    }

    return (
        <main className='products'>
            <section className='products-header'>
                <h1>Familias</h1>
                <div className='products-actions'>
                    <button type='button' className='products-button products-button-primary' onClick={() => openForm(null)}>
                        <Plus size={20} />Agregar familia
                    </button>
                </div>
            </section>

            <p className='families-intro'>
                Cada familia define la importación y el margen de sus productos. Un producto con valor propio no cambia
                cuando cambia su familia.
            </p>

            {notice && (
                <Notice key={notice.id} onClose={() => closeNotice(notice.id)}>
                    {notice.text}
                </Notice>
            )}

            {families.length > 0 && (
                <div className='products-view-toggle families-toggle' role='tablist' aria-label='Estado de las familias'>
                    {views.map(({ key, label, Icon, matches }) => (
                        <button
                            key={key}
                            type='button'
                            role='tab'
                            id={`families-tab-${key}`}
                            aria-selected={view === key}
                            aria-controls='families-panel'
                            className={view === key ? 'active' : ''}
                            onClick={() => setView(key)}
                        >
                            <Icon size={16} />{label} ({families.filter(matches).length})
                        </button>
                    ))}
                </div>
            )}

            {familias.cargando ? (
                <p className='products-status' role='status'>Cargando familias…</p>
            ) : familias.error ? (
                <div className='products-status products-status-error' role='alert'>
                    <p>{familias.error}</p>
                    <button type='button' className='products-status-button' onClick={familias.recargar}>
                        Reintentar
                    </button>
                </div>
            ) : families.length === 0 ? (
                <section className='products-empty'>
                    <h2>Todavía no hay familias</h2>
                    <p>Agréguelas aquí o se crean solas al cargar el Excel del catálogo.</p>
                </section>
            ) : shown.length === 0 ? (
                <section className='products-empty' id='families-panel' role='tabpanel' aria-labelledby={`families-tab-${view}`}>
                    <h2>No hay familias {view === 'activas' ? 'activas' : 'desactivadas'}</h2>
                    <p>
                        {view === 'activas'
                            ? 'Reactive una desde la pestaña «Desactivadas» o agregue una nueva.'
                            : 'Las familias que desactive aparecen aquí, con sus productos fuera de la tienda.'}
                    </p>
                </section>
            ) : (
                <div className='product-table-wrapper' id='families-panel' role='tabpanel' aria-labelledby={`families-tab-${view}`}>
                    <table className='product-table'>
                        <thead>
                            <tr>
                                <th scope='col'>Nombre</th>
                                <th scope='col'>Descripción</th>
                                <th scope='col' className='product-table-number'>Importación</th>
                                <th scope='col' className='product-table-number'>Margen</th>
                                <th scope='col' className='product-table-number'>Productos</th>
                                <th scope='col'>Estado</th>
                                <th scope='col'><span className='product-table-hidden'>Acciones</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((family) => (
                                <tr key={family.name}>
                                    <td className='families-name'>{family.name}</td>
                                    <td className='families-description'>{family.description || '—'}</td>
                                    <td className='product-table-number'>{formatPercent(family.importacionPct)}</td>
                                    <td className='product-table-number'>{formatPercent(family.margenPct)}</td>
                                    <td className='product-table-number'>{family.productCount}</td>
                                    <td>
                                        {family.active ? (
                                            <span className='chip chip-ok'><CircleCheck size={16} />Activa</span>
                                        ) : (
                                            <span className='chip'><EyeOff size={16} />Inactiva</span>
                                        )}
                                    </td>
                                    <td>
                                        <div className='product-table-actions'>
                                            <button
                                                type='button'
                                                className='product-table-button'
                                                aria-label={`Editar ${family.name}`}
                                                onClick={() => openForm(family)}
                                            >
                                                <Pencil size={16} />Editar
                                            </button>
                                            {family.active ? (
                                                <button
                                                    type='button'
                                                    className='product-table-button'
                                                    aria-label={`Desactivar ${family.name}`}
                                                    onClick={() => askAction('desactivar', family)}
                                                >
                                                    <PowerOff size={16} />Desactivar
                                                </button>
                                            ) : (
                                                <button
                                                    type='button'
                                                    className='product-table-button'
                                                    aria-label={`Reactivar ${family.name}`}
                                                    onClick={() => askAction('reactivar', family)}
                                                >
                                                    <Power size={16} />Reactivar
                                                </button>
                                            )}
                                            <button
                                                type='button'
                                                className='product-table-button product-table-button-danger'
                                                aria-label={`Eliminar ${family.name}`}
                                                onClick={() => askAction('eliminar', family)}
                                            >
                                                <Trash2 size={16} />Eliminar
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ModalPresence>
                {form && <FamilyForm family={form.family} onClose={() => setForm(null)} onSave={handleSave} />}
            </ModalPresence>

            <ModalPresence>
                {pending && (
                    <ConfirmDialog
                        {...dialogByAction[pending.action](pending.family)}
                        onConfirm={runAction}
                        onCancel={() => setPending(null)}
                    />
                )}
            </ModalPresence>
        </main>
    )
}

export default Families
