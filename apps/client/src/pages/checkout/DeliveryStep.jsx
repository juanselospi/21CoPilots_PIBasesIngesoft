import { useEffect, useId } from 'react'
import AddressFields from '../../components/address-fields/AddressFields.jsx'
import { priceFormat } from '../../components/product-card/productFormat.js'
import { useFormulario } from '../../hooks/useFormulario.js'
import { reglasDeEntrega } from '../../utils/checkout.js'
import StepTitle from './StepTitle.jsx'

// Paso 1: la modalidad con su costo y la direccion, que no se pide con "Entrega personal".
// `addressHint` dice de donde salio la direccion que viene llena (null si Mi cuenta no tenia)
function DeliveryStep({ deliveries, values, selected, onSelect, serverError, onContinue, addressHint = null }) {
    const {
        valores, errores, formularioRef, cambiarCampo, validar, erroresServidor, atributosCampo, idError,
    } = useFormulario(values, reglasDeEntrega(selected))
    const hintId = useId()

    // Si el servidor rechazo algo de este paso, al volver aqui sale marcado
    useEffect(() => {
        if (serverError) erroresServidor(serverError.campos, serverError.message)
        // Solo al entrar al paso
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const selectDelivery = (modalidad) => {
        cambiarCampo('modalidadEntrega', modalidad)
        onSelect(modalidad)
    }

    const handleSubmit = (event) => {
        event.preventDefault()
        if (validar()) onContinue(valores)
    }

    return (
        <form ref={formularioRef} className='checkout-form' onSubmit={handleSubmit} noValidate>
            <StepTitle>¿Cómo quiere recibir su pedido?</StepTitle>

            <fieldset
                className='checkout-options'
                aria-describedby={errores.modalidadEntrega ? idError('modalidadEntrega') : undefined}
            >
                <legend>Modalidad de entrega</legend>
                {deliveries.map(({ modalidad, nombre, costo }) => (
                    <label key={modalidad} className='checkout-option'>
                        <input
                            type='radio'
                            name='modalidadEntrega'
                            value={modalidad}
                            checked={valores.modalidadEntrega === modalidad}
                            onChange={() => selectDelivery(modalidad)}
                        />
                        <span className='checkout-option-name'>{nombre}</span>
                        <span className='checkout-option-price'>{priceFormat.format(costo)}</span>
                    </label>
                ))}
                {errores.modalidadEntrega && (
                    <p id={idError('modalidadEntrega')} className='checkout-field-error'>{errores.modalidadEntrega}</p>
                )}
            </fieldset>

            {selected?.exigeDireccion && (
                <div className='checkout-address'>
                    <AddressFields
                        legend='Dirección de entrega'
                        valores={valores}
                        onChange={cambiarCampo}
                        atributosCampo={atributosCampo}
                        describedBy={addressHint ? hintId : undefined}
                        renderField={({ campo, etiqueta, inputId, control }) => (
                            <div className='checkout-field'>
                                <label htmlFor={inputId}>{etiqueta}</label>
                                {control}
                                {errores[campo] && <p id={idError(campo)} className='checkout-field-error'>{errores[campo]}</p>}
                            </div>
                        )}
                    />
                    {addressHint && <p id={hintId} className='checkout-hint'>{addressHint}</p>}
                </div>
            )}

            {selected && !selected.exigeDireccion && (
                <p className='checkout-hint'>Coordinamos la entrega con usted; no hace falta una dirección.</p>
            )}

            <div className='checkout-actions checkout-actions-end'>
                <button type='submit' className='checkout-primary'>Continuar al pago</button>
            </div>
        </form>
    )
}

export default DeliveryStep
