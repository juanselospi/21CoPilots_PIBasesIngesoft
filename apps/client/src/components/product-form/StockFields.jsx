import { readStockInput } from './stockInput.js'
import InputUnit from '../input-unit/InputUnit.jsx'

// Existencias y contrapedido; los usan los modales de agregar y editar producto.
// `onChange` recibe el campo ('stock', 'minStock' o 'backorder') y su valor nuevo.
// La existencia mínima solo sale si se pasa `minStock` (el modal de editar).
function StockFields({
    stock, backorder, error, inputProps, errorId, disabled, optional = false, onChange,
    minStock, minStockError, minStockInputProps, minStockErrorId,
}) {
    const handleNumberChange = (field, input) => {
        const value = readStockInput(input)
        if (value !== null) onChange(field, value)
    }

    // RN-03: sin existencias, la tienda solo lo muestra si admite contrapedido
    const hidden = Number(stock || 0) === 0 && !backorder

    return (
        <section className='product-form-stock'>
            <label className='product-form-field'>
                <span>Existencias{optional && <small className='product-form-optional'> (opcional)</small>}</span>
                <div className='product-form-input'>
                    <input
                        type='text'
                        inputMode='numeric'
                        disabled={disabled}
                        placeholder={optional ? '0' : undefined}
                        {...inputProps}
                        value={stock}
                        onChange={(event) => handleNumberChange('stock', event.target.value)}
                    />
                    <InputUnit unit='unidades' />
                </div>
                {error && <p id={errorId} className='product-form-error'>{error}</p>}
            </label>

            {minStock !== undefined && (
                <label className='product-form-field'>
                    <span>Existencia mínima</span>
                    <div className='product-form-input'>
                        <input
                            type='text'
                            inputMode='numeric'
                            disabled={disabled}
                            {...minStockInputProps}
                            value={minStock}
                            onChange={(event) => handleNumberChange('minStock', event.target.value)}
                        />
                        <InputUnit unit='unidades' />
                    </div>
                    <p className='product-form-hint'>Avisa cuando las existencias lleguen a este número. 0 = sin aviso.</p>
                    {minStockError && <p id={minStockErrorId} className='product-form-error'>{minStockError}</p>}
                </label>
            )}

            <label className='product-form-check'>
                <input
                    type='checkbox'
                    className='casilla'
                    disabled={disabled}
                    checked={backorder}
                    onChange={(event) => onChange('backorder', event.target.checked)}
                />
                <span>Admite contrapedido (se puede vender sin existencias)</span>
            </label>

            {hidden && <p className='product-form-hint'>Sin existencias ni contrapedido, no se muestra en la tienda.</p>}
        </section>
    )
}

export default StockFields
