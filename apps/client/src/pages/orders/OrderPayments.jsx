import { useEffect, useId, useRef, useState } from 'react'
import ConfirmDialog from '../../components/confirm-dialog/ConfirmDialog.jsx'
import { priceFormat } from '../../components/product-card/productFormat.js'
import { dateTimeFormat } from '../merchandise/merchandiseFormat.js'
import { nombreDelMetodo } from '../../utils/checkout.js'
import { APROBADO, LARGO_MAXIMO_DEL_MOTIVO, RECHAZADO, accionesDelPago, mensajeAlConfirmar } from '../../utils/pagos.js'
import { PaymentStatusChip } from './OrderChips.jsx'

const formatDate = (fecha) => dateTimeFormat.format(new Date(fecha))

// Quién revisó el pago y cuándo; el motivo de un rechazo es lo mismo que ve el cliente
function reviewText({ estadoPago, revisadoPor, fechaRevision }) {
    if (!fechaRevision) return null
    const verb = estadoPago === APROBADO ? 'Confirmado' : estadoPago === RECHAZADO ? 'Rechazado' : null
    if (!verb) return null
    return `${verb}${revisadoPor ? ` por ${revisadoPor}` : ''} el ${formatDate(fechaRevision)}`
}

// Los pagos del pedido (HU-32), el más reciente primero. Un pago pendiente lleva sus botones:
// «Confirmar pago» (SINPE) o «Pago recibido» (efectivo y contra entrega), y «Rechazar pago».
export function OrderPayments({ order, busy, onReview }) {
    return (
        <section className='order-card'>
            <h2>Pagos</h2>
            {order.pagos.length === 0 ? (
                <p className='orders-secondary'>Este pedido no tiene pagos registrados.</p>
            ) : (
                <ul className='order-payments'>
                    {order.pagos.map((pago) => {
                        const actions = accionesDelPago(pago, order.estado)
                        const review = reviewText(pago)
                        return (
                            <li key={pago.numReferencia}>
                                <div className='order-payment-head'>
                                    <span className='order-payment-method'>
                                        <strong>{nombreDelMetodo(pago.metodoPago)}</strong>
                                        <span className='orders-secondary'>{formatDate(pago.fecha)}</span>
                                    </span>
                                    <PaymentStatusChip estadoPago={pago.estadoPago} metodoPago={pago.metodoPago} />
                                    <strong className='order-payment-amount'>{priceFormat.format(pago.monto)}</strong>
                                </div>
                                {(pago.numComprobante || review) && (
                                    <p className='orders-secondary'>
                                        {[pago.numComprobante && `Comprobante ${pago.numComprobante}`, review].filter(Boolean).join(' · ')}
                                    </p>
                                )}
                                {pago.estadoPago === RECHAZADO && pago.motivoRechazo && (
                                    <p className='order-payment-reason'>Motivo: {pago.motivoRechazo}</p>
                                )}
                                {actions.length > 0 && (
                                    <div className='order-actions'>
                                        {actions.map(({ accion, etiqueta }) => (
                                            <button
                                                key={accion}
                                                type='button'
                                                className={`products-button ${accion === 'rechazar' ? 'order-button-cancel' : 'products-button-primary'}`}
                                                disabled={busy}
                                                onClick={() => onReview({ pago, accion, etiqueta })}
                                            >
                                                {etiqueta}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}

// Confirmar o rechazar un pago. El rechazo pide el motivo, que el cliente ve en su pedido
export function PaymentReviewDialog({ review, onConfirm, onCancel }) {
    const [reason, setReason] = useState('')
    const { pago, accion, etiqueta } = review
    const rejecting = accion === 'rechazar'
    const amount = `${nombreDelMetodo(pago.metodoPago)} por ${priceFormat.format(pago.monto)}`

    return (
        <ConfirmDialog
            title={rejecting ? `¿Rechazar el pago de ${amount}?` : `¿${etiqueta}: ${amount}?`}
            message={rejecting
                ? 'El pedido sigue igual y el pago queda rechazado. El cliente ve el motivo en su pedido. Esto no se puede deshacer.'
                : mensajeAlConfirmar(pago)}
            confirmLabel={etiqueta}
            busyLabel={rejecting ? 'Rechazando…' : 'Confirmando…'}
            cancelLabel='Volver'
            confirmDisabled={rejecting && !reason.trim()}
            onConfirm={() => onConfirm(rejecting ? reason.trim() : null)}
            onCancel={onCancel}
        >
            {rejecting && <RejectReason value={reason} onChange={setReason} />}
        </ConfirmDialog>
    )
}

// Recibe el foco al abrir: sin motivo no se puede rechazar
function RejectReason({ value, onChange }) {
    const id = useId()
    const ref = useRef(null)
    useEffect(() => ref.current?.focus(), [])

    return (
        <div className='order-payment-reject'>
            <label htmlFor={id}>Motivo del rechazo</label>
            <textarea
                id={id}
                ref={ref}
                rows={3}
                maxLength={LARGO_MAXIMO_DEL_MOTIVO}
                placeholder='Por ejemplo: el comprobante no aparece en la cuenta del negocio.'
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
            <span className='orders-secondary'>{value.length}/{LARGO_MAXIMO_DEL_MOTIVO}</span>
        </div>
    )
}
