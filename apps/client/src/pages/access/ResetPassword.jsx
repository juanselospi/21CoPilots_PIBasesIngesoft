import { useEffect, useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Check, X } from 'lucide-react'
import './Access.css'
import PasswordField from './PasswordField.jsx'
import PasswordRules from '../../components/password-rules/PasswordRules.jsx'
import { restablecerContrasena, revisarEnlaceDeRecuperacion } from '../../api/sesion.js'
import { useFormulario } from '../../hooks/useFormulario.js'
import { reglasContrasena } from '../../utils/politicaContrasena.js'

const INVALID_TOKEN = 'TOKEN_INVALIDO'
const resetFields = {
    contrasenaNueva: { obligatorio: true, ...reglasContrasena },
    confirmarContrasena: {
        obligatorio: true,
        igualA: 'contrasenaNueva',
        mensajeIgualA: 'Las contraseñas no coinciden.',
    },
}

// Pantalla a la que lleva el enlace del correo: /restablecer?token=...
// El enlace se revisa al abrirlo, así un enlace usado o vencido se rechaza antes de escribir nada.
// Al guardar se vuelve a revisar, por si venció mientras tanto
function ResetPassword() {
    const [searchParams] = useSearchParams()
    const token = searchParams.get('token')
    // 'checking' mientras se revisa el enlace, 'form' mientras se llena, 'done' si se cambió
    // e 'invalid' si el enlace no funciona o no trae token
    const [status, setStatus] = useState(token ? 'checking' : 'invalid')

    useEffect(() => {
        if (!token) return
        const controller = new AbortController()
        revisarEnlaceDeRecuperacion(token, { signal: controller.signal })
            .then(() => setStatus('form'))
            .catch((error) => {
                if (controller.signal.aborted) return
                // Si falla por otra cosa (sin conexión, por ejemplo) se deja llenar el formulario y se revisa al guardar
                setStatus(error.codigo === INVALID_TOKEN ? 'invalid' : 'form')
            })
        return () => controller.abort()
    }, [token])

    if (status === 'checking') {
        return (
            <div className='access-form access-result' role='status'>
                <p>Revisando el enlace…</p>
            </div>
        )
    }

    if (status === 'done') {
        return (
            <div className='access-form access-result' role='status'>
                <span className='access-result-icon' aria-hidden='true'><Check size={28} /></span>
                <h1>Tu contraseña se actualizó</h1>
                <p>Ya puedes iniciar sesión con la contraseña nueva.</p>
                <Link to='/acceso' className='access-submit'>Iniciar sesión</Link>
            </div>
        )
    }

    if (status === 'invalid') {
        return (
            <div className='access-form access-result' role='alert'>
                <span className='access-result-icon access-result-icon-error' aria-hidden='true'><X size={28} /></span>
                <h1>El enlace no funciona</h1>
                <p>El enlace no es válido o ya venció. Cada enlace se puede usar una sola vez, pide uno nuevo.</p>
                <Link to='/recuperar-contrasena' className='access-submit'>Pedir otro enlace</Link>
                <Link to='/acceso' className='access-secondary'>Volver a iniciar sesión</Link>
            </div>
        )
    }

    return <ResetForm token={token} onDone={() => setStatus('done')} onInvalidToken={() => setStatus('invalid')} />
}

function ResetForm({ token, onDone, onInvalidToken }) {
    const {
        valores, errores, formularioRef, cambiarCampo, validar,
        erroresServidor, atributosCampo, idError,
    } = useFormulario({ contrasenaNueva: '', confirmarContrasena: '' }, resetFields)
    const [sending, setSending] = useState(false)
    const [error, setError] = useState(null)
    const rulesId = useId()

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (sending || !validar()) return

        setSending(true)
        setError(null)
        try {
            await restablecerContrasena(token, valores.contrasenaNueva)
            onDone()
        } catch (resetError) {
            if (resetError.codigo === INVALID_TOKEN) {
                onInvalidToken()
                return
            }
            setError(resetError.message)
            erroresServidor(resetError.detalles?.campos)
            setSending(false)
        }
    }

    const setField = (campo, valor) => {
        cambiarCampo(campo, valor)
        setError(null)
    }

    // Junta el id del error (si hay) con el de la lista de requisitos para aria-describedby
    const newPasswordBase = atributosCampo('contrasenaNueva')
    const newPasswordAttributes = {
        ...newPasswordBase,
        'aria-describedby': [newPasswordBase['aria-describedby'], rulesId].filter(Boolean).join(' '),
    }

    return (
        <form ref={formularioRef} className='access-form' onSubmit={handleSubmit} noValidate>
            <div className='access-heading'>
                <h1>Nueva contraseña</h1>
                <p>Escribe la contraseña nueva para tu cuenta.</p>
            </div>

            {error && <p className='access-error' role='alert'>{error}</p>}

            <PasswordField
                label='Nueva contraseña'
                value={valores.contrasenaNueva}
                onChange={(valor) => setField('contrasenaNueva', valor)}
                disabled={sending}
                inputAttributes={newPasswordAttributes}
                error={errores.contrasenaNueva}
                errorId={idError('contrasenaNueva')}
            >
                <PasswordRules id={rulesId} value={valores.contrasenaNueva} />
            </PasswordField>

            <PasswordField
                label='Confirmar contraseña'
                value={valores.confirmarContrasena}
                onChange={(valor) => setField('confirmarContrasena', valor)}
                disabled={sending}
                inputAttributes={atributosCampo('confirmarContrasena')}
                error={errores.confirmarContrasena}
                errorId={idError('confirmarContrasena')}
            />

            <button type='submit' className='access-submit' disabled={sending}>
                {sending ? 'Guardando…' : 'Guardar contraseña'}
            </button>
        </form>
    )
}

export default ResetPassword
