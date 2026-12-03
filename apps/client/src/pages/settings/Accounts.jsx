import { useRef, useState } from 'react'
import { CircleCheck, Crown, EyeOff, Plus, Power, PowerOff } from 'lucide-react'
import '../../components/product-table/ProductTable.css'
import ConfirmDialog from '../../components/confirm-dialog/ConfirmDialog.jsx'
import Notice from '../../components/notice/Notice.jsx'
import { useRecursoRemoto } from '../../hooks/useRecursoRemoto.js'
import { useSesion } from '../../hooks/useSesion.js'
import AccountForm from './AccountForm.jsx'
import ModalPresence from '../../components/modal-presence/ModalPresence.jsx'

// Texto del diálogo de confirmación de cada acción
const dialogByAction = {
    desactivar: ({ nombre }) => ({
        title: `Desactivar a ${nombre}`,
        message: 'Ya no podrá entrar al panel y se cierran sus sesiones abiertas. La cuenta no se borra: lo que hizo sigue en la bitácora.',
        confirmLabel: 'Desactivar cuenta',
        busyLabel: 'Desactivando…',
    }),
    reactivar: ({ nombre }) => ({
        title: `Reactivar a ${nombre}`,
        message: 'Podrá volver a entrar al panel con su correo y su contraseña.',
        confirmLabel: 'Reactivar cuenta',
        busyLabel: 'Reactivando…',
    }),
}

const noticeByAction = {
    desactivar: ({ nombre }) => `Se desactivó la cuenta de ${nombre}.`,
    reactivar: ({ nombre }) => `Se reactivó la cuenta de ${nombre}.`,
}

// Secciones «Empleados» (HU-02) y «Auditores» (HU-30) de «Cuentas y bitácora»: consulta, crea, desactiva
// y reactiva cuentas. `kind` es EMPLOYEES o AUDITORS de accountKinds.js.
function Accounts({ kind }) {
    const { usuario } = useSesion()
    const cuentas = useRecursoRemoto((signal) => kind.listar({ signal }), [kind])
    const accounts = cuentas.datos ?? []
    const [creating, setCreating] = useState(false)
    // Acción esperando confirmación: { action, account }
    const [pending, setPending] = useState(null)
    // Aviso de éxito: { id, text }; cada uno lleva su id para arrancar con su propio tiempo
    const [notice, setNotice] = useState(null)
    const noticeId = useRef(0)
    const showNotice = (text) => setNotice({ id: ++noticeId.current, text })
    // Solo lo quita si sigue siendo el mismo: uno viejo no cierra a uno nuevo
    const closeNotice = (id) => setNotice((current) => (current?.id === id ? null : current))

    // Quien creó la cuenta se muestra por su nombre: un empleado está en la misma lista; un auditor
    // lo creó el propietario, que es quien ve esta pantalla
    const nameOf = (correo) =>
        accounts.find((account) => account.correo === correo)?.nombre
        ?? (correo === usuario?.correo ? usuario.nombre : correo)

    // Crea la cuenta, cierra el modal y recarga la tabla. Le devuelve al modal el error si el servidor la rechazó.
    const handleCreate = async (values) => {
        try {
            const creada = await kind.crear(values)
            setCreating(false)
            showNotice(kind.created(creada.nombre))
            cuentas.recargar()
            return {}
        } catch (error) {
            return { error: error.message, fields: error.detalles?.campos ?? [] }
        }
    }

    // Si falla, el diálogo muestra el mensaje del servidor
    const runAction = async () => {
        const { action, account } = pending
        await kind.cambiarActivo(account.correo, action === 'reactivar')
        setPending(null)
        showNotice(noticeByAction[action](account))
        cuentas.recargar()
    }

    const openForm = () => {
        setNotice(null)
        setCreating(true)
    }

    const askAction = (action, account) => {
        setNotice(null)
        setPending({ action, account })
    }

    return (
        <section className='settings-section'>
            <div className='settings-section-header'>
                <div>
                    <h2>{kind.title}</h2>
                    <p>{kind.description}</p>
                </div>
                <button type='button' className='products-button products-button-primary' onClick={openForm}>
                    <Plus size={20} />{kind.addLabel}
                </button>
            </div>

            {notice && (
                <Notice key={notice.id} onClose={() => closeNotice(notice.id)}>
                    {notice.text}
                </Notice>
            )}

            {cuentas.cargando ? (
                <p className='products-status' role='status'>{kind.loading}</p>
            ) : cuentas.error ? (
                <div className='products-status products-status-error' role='alert'>
                    <p>{cuentas.error}</p>
                    <button type='button' className='products-status-button' onClick={cuentas.recargar}>
                        Reintentar
                    </button>
                </div>
            ) : accounts.length === 0 && kind.empty ? (
                <section className='products-empty'>
                    <h2>{kind.empty.title}</h2>
                    <p>{kind.empty.text}</p>
                </section>
            ) : (
                <div className='product-table-wrapper'>
                    <table className='product-table'>
                        <thead>
                            <tr>
                                <th scope='col'>Nombre</th>
                                <th scope='col'>Correo</th>
                                <th scope='col'>Estado</th>
                                <th scope='col'>Creado por</th>
                                <th scope='col'><span className='product-table-hidden'>Acciones</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {accounts.map((account) => (
                                <tr key={account.correo}>
                                    <td>
                                        <div className='settings-name'>
                                            {account.nombre}
                                            {account.esPropietario && <span className='chip chip-info'><Crown size={16} />Propietario</span>}
                                        </div>
                                    </td>
                                    <td>{account.correo}</td>
                                    <td>
                                        {account.activo ? (
                                            <span className='chip chip-ok'><CircleCheck size={16} />Activo</span>
                                        ) : (
                                            <span className='chip'><EyeOff size={16} />Inactivo</span>
                                        )}
                                    </td>
                                    <td>{account.creadoPor ? nameOf(account.creadoPor) : '—'}</td>
                                    <td>
                                        {/* La cuenta del propietario no se puede desactivar */}
                                        {!account.esPropietario && (
                                            <div className='product-table-actions'>
                                                {account.activo ? (
                                                    <button
                                                        type='button'
                                                        className='product-table-button product-table-button-danger'
                                                        aria-label={`Desactivar a ${account.nombre}`}
                                                        onClick={() => askAction('desactivar', account)}
                                                    >
                                                        <PowerOff size={16} />Desactivar
                                                    </button>
                                                ) : (
                                                    <button
                                                        type='button'
                                                        className='product-table-button'
                                                        aria-label={`Reactivar a ${account.nombre}`}
                                                        onClick={() => askAction('reactivar', account)}
                                                    >
                                                        <Power size={16} />Reactivar
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ModalPresence>
                {creating && <AccountForm title={kind.addLabel} onClose={() => setCreating(false)} onSave={handleCreate} />}
            </ModalPresence>

            <ModalPresence>
                {pending && (
                    <ConfirmDialog
                        {...dialogByAction[pending.action](pending.account)}
                        onConfirm={runAction}
                        onCancel={() => setPending(null)}
                    />
                )}
            </ModalPresence>
        </section>
    )
}

export default Accounts
