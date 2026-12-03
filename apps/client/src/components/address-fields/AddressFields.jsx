import { Fragment, useId } from 'react'
import Select from '../select/Select.jsx'
import { OPCIONES_DE_PROVINCIA, PARTES_DE_LA_DIRECCION } from '../../utils/direccion.js'
import './AddressFields.css'

// Los cuatro campos de la dirección, agrupados bajo `legend`: la provincia en un selector y el
// cantón, el distrito y la dirección exacta escritos. Arma cada control con sus atributos y deja
// el envoltorio a cada formulario, que tiene su propio estilo: `renderField({ campo, etiqueta,
// inputId, control })` devuelve la etiqueta, el control y el mensaje de error.
// `selectClassName` iguala el selector a los campos de la tienda; en el panel el borde lo pone la caja.
function AddressFields({
    legend, valores, onChange, atributosCampo, disabled, renderField, describedBy, selectClassName = 'address-province',
}) {
    const id = useId()

    return (
        <fieldset className='address-fieldset' aria-describedby={describedBy}>
            <legend>{legend}</legend>
            <div className='address-grid'>
                {PARTES_DE_LA_DIRECCION.map(({ campo, etiqueta, multilinea, autoComplete, maxLength, placeholder }) => {
                    const inputId = `${id}-${campo}`
                    let control
                    if (campo === 'provincia') {
                        control = (
                            <Select
                                id={inputId}
                                className={selectClassName}
                                {...atributosCampo(campo)}
                                value={valores.provincia}
                                onChange={(valor) => onChange('provincia', valor)}
                                options={OPCIONES_DE_PROVINCIA}
                                disabled={disabled}
                            />
                        )
                    } else {
                        const Input = multilinea ? 'textarea' : 'input'
                        control = (
                            <Input
                                id={inputId}
                                type={multilinea ? undefined : 'text'}
                                rows={multilinea ? 2 : undefined}
                                autoComplete={autoComplete}
                                maxLength={maxLength}
                                placeholder={placeholder}
                                {...atributosCampo(campo)}
                                value={valores[campo]}
                                onChange={(event) => onChange(campo, event.target.value)}
                                disabled={disabled}
                            />
                        )
                    }
                    return <Fragment key={campo}>{renderField({ campo, etiqueta, inputId, control })}</Fragment>
                })}
            </div>
        </fieldset>
    )
}

export default AddressFields
