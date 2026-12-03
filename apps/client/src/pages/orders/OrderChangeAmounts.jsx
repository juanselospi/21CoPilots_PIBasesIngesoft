import { Fragment } from 'react'
import { priceFormat } from '../../components/product-card/productFormat.js'
import { filasDeMontos } from '../../utils/pedidosAdmin.js'

// Los montos de un cambio antes de confirmarlo (HU-31): pagado, total actual y nuevo, y el crédito
// exacto o lo que falta cobrar. `preview` es lo que devuelve useMontosDelCambio.
// Si el servidor rechaza el cambio, aquí se muestra el motivo: guardarlo fallaría igual.
function OrderChangeAmounts({ preview }) {
    return (
        <div className='order-change-amounts' aria-live='polite'>
            {preview.cargando ? (
                <p className='orders-secondary' role='status'>Calculando montos…</p>
            ) : preview.error ? (
                <p className='confirm-dialog-error' role='alert'>{preview.error}</p>
            ) : preview.datos && (
                <dl className='order-totals'>
                    {filasDeMontos(preview.datos).map(({ etiqueta, monto, destacado }) => (
                        <Fragment key={etiqueta}>
                            <dt className={destacado ? 'order-change-key' : undefined}>{etiqueta}</dt>
                            <dd className={destacado ? 'order-change-key' : undefined}>{priceFormat.format(monto)}</dd>
                        </Fragment>
                    ))}
                </dl>
            )}
        </div>
    )
}

export default OrderChangeAmounts
