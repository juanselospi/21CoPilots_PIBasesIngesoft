import { useState } from 'react'
import { Link } from 'react-router'
import { Check } from 'lucide-react'
import './Contact.css'
import { enviarMensajeDeContacto } from '../../api/contacto.js'
import { useFormulario } from '../../hooks/useFormulario.js'
import { useSesion } from '../../hooks/useSesion.js'
import {
    LIMITES_DEL_CONTACTO, contactoInicial, definicionDelContacto, mensajeDeContacto,
} from '../../utils/contacto.js'

const FIELDS = [
    { name: 'nombre', label: 'Nombre', autoComplete: 'name' },
    { name: 'correo', label: 'Correo electrónico', type: 'email', autoComplete: 'email', placeholder: 'nombre@correo.com' },
    { name: 'asunto', label: 'Asunto' },
]

// PB-04, RF-56: página de contacto de la tienda; el mensaje le llega al correo del negocio.
// Espera a la sesión para llenar el nombre y el correo de quien ya inició sesión
function Contact() {
    const { usuario, cargando } = useSesion()

    if (cargando) return <main className='contact' aria-busy='true' />
    return <ContactForm key={usuario?.correo ?? ''} usuario={usuario} />
}

function ContactForm({ usuario }) {
    const {
        valores, errores, formularioRef, cambiarCampo, validar,
        erroresServidor, reiniciar, atributosCampo, idError,
    } = useFormulario(contactoInicial(usuario), definicionDelContacto)
    const [sending, setSending] = useState(false)
    const [error, setError] = useState(null)
    const [sent, setSent] = useState(false)

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (sending || !validar()) return

        setSending(true)
        setError(null)
        try {
            await enviarMensajeDeContacto(mensajeDeContacto(valores))
            setSent(true)
        } catch (sendError) {
            setError(sendError.message)
            erroresServidor(sendError.detalles?.campos)
        }
        setSending(false)
    }

    const setField = (campo, valor) => {
        cambiarCampo(campo, valor)
        setError(null)
    }

    const writeAnother = () => {
        reiniciar(contactoInicial(usuario))
        setSent(false)
    }

    if (sent) {
        return (
            <main className='contact'>
                <div className='contact-card contact-result' role='status'>
                    <span className='contact-result-icon' aria-hidden='true'><Check size={28} /></span>
                    <h1>Recibimos tu mensaje</h1>
                    <p>Te responderemos a <strong>{valores.correo.trim()}</strong> lo antes posible.</p>
                    <div className='contact-result-actions'>
                        <Link to='/catalogo' className='contact-submit'>Seguir comprando</Link>
                        <button type='button' className='contact-secondary' onClick={writeAnother}>
                            Escribir otro mensaje
                        </button>
                    </div>
                </div>
            </main>
        )
    }

    return (
        <main className='contact'>
            <div className='contact-heading'>
                <h1>Contáctanos</h1>
                <p>¿Tienes una consulta sobre un producto o un pedido? Escríbenos y te responderemos por correo.</p>
            </div>

            <form ref={formularioRef} className='contact-card contact-form' onSubmit={handleSubmit} noValidate>
                {error && <p className='contact-error' role='alert'>{error}</p>}

                {FIELDS.map(({ name, label, ...input }) => (
                    <label key={name} className='contact-field'>
                        <span>{label}</span>
                        <input
                            className='control'
                            maxLength={LIMITES_DEL_CONTACTO[name]}
                            {...input}
                            {...atributosCampo(name)}
                            value={valores[name]}
                            onChange={(event) => setField(name, event.target.value)}
                            disabled={sending}
                        />
                        {errores[name] && <p id={idError(name)} className='contact-field-error'>{errores[name]}</p>}
                    </label>
                ))}

                <label className='contact-field'>
                    <span>Mensaje</span>
                    <textarea
                        className='control'
                        rows={6}
                        maxLength={LIMITES_DEL_CONTACTO.mensaje}
                        {...atributosCampo('mensaje')}
                        value={valores.mensaje}
                        onChange={(event) => setField('mensaje', event.target.value)}
                        disabled={sending}
                    />
                    {errores.mensaje && <p id={idError('mensaje')} className='contact-field-error'>{errores.mensaje}</p>}
                </label>

                <button type='submit' className='contact-submit' disabled={sending}>
                    {sending ? 'Enviando…' : 'Enviar mensaje'}
                </button>
            </form>
        </main>
    )
}

export default Contact
