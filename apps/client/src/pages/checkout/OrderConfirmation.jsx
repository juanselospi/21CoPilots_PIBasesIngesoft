import { Link, Navigate, useLocation } from 'react-router'
import { CircleCheck } from 'lucide-react'
import './Checkout.css'
import { priceFormat } from '../../components/product-card/productFormat.js'
import { useCarrito } from '../../hooks/useCarrito.js'
import { useRecursoRemoto } from '../../hooks/useRecursoRemoto.js'
import { MY_ORDERS_PATH, backState, catalogPath, invoicePath } from '../../routes.js'
import { nombreDelMetodo } from '../../utils/checkout.js'
import { textoDeLaDireccion } from '../../utils/direccion.js'
import { APROBADO, PENDIENTE, avisoDeFacturaPendiente } from '../../utils/pagos.js'
import { PaymentStatusChip } from '../orders/OrderChips.jsx'

const orderStates = { colocado: 'Colocado' }

// Pantalla despues de comprar. El pedido llega en el estado de la navegacion,
// por eso sobrevive a recargar pero sin el no hay nada que mostrar
function OrderConfirmation() {
    const location = useLocation()
    const { pedido, deliveryName } = location.state ?? {}
    const { actualizar } = useCarrito()
    // El carrito ya se convirtio en pedido, asi el contador del header baja a 0
    useRecursoRemoto((signal) => actualizar(signal), [])

    if (!pedido) return <Navigate to='/' replace />

    return (
        <main className='checkout'>
            <div className='checkout-section checkout-confirmation'>
                <div className='checkout-confirmation-heading'>
                    <CircleCheck size={48} aria-hidden='true' />
                    <h1>¡Gracias por su compra!</h1>
                    <p className='checkout-confirmation-number'>Pedido n.º {pedido.numCarrito}</p>
                </div>

                <dl className='checkout-totals'>
                    <div>
                        <dt>Estado del pedido</dt>
                        <dd><span className='chip chip-info'>{orderStates[pedido.estado] ?? pedido.estado}</span></dd>
                    </div>
                    <div>
                        <dt>Pago</dt>
                        <dd><PaymentStatusChip estadoPago={pedido.pago.resultado} metodoPago={pedido.metodoPago} /></dd>
                    </div>
                    <div>
                        <dt>Medio de pago</dt>
                        <dd>{nombreDelMetodo(pedido.metodoPago)}</dd>
                    </div>
                    <div>
                        <dt>Entrega</dt>
                        <dd>{deliveryName ?? pedido.modalidadEntrega}</dd>
                    </div>
                    {pedido.direccion && (
                        <div>
                            <dt>Dirección</dt>
                            <dd>{textoDeLaDireccion(pedido.direccion)}</dd>
                        </div>
                    )}
                </dl>

                <ul className='checkout-review-lines' aria-label='Productos del pedido'>
                    {pedido.lineas.map((linea) => (
                        <li key={linea.sku}>
                            <span className='checkout-review-name'>{linea.cantidad} × {linea.nombre}</span>
                            <span className='checkout-review-price'>{priceFormat.format(linea.precioFinal * linea.cantidad)}</span>
                        </li>
                    ))}
                </ul>

                <dl className='checkout-totals'>
                    <div>
                        <dt>Subtotal</dt>
                        <dd>{priceFormat.format(pedido.subtotal)}</dd>
                    </div>
                    <div>
                        <dt>Impuesto</dt>
                        <dd>{priceFormat.format(pedido.impuesto)}</dd>
                    </div>
                    <div>
                        <dt>Envío</dt>
                        <dd>{priceFormat.format(pedido.costoEntrega)}</dd>
                    </div>
                    <div className='checkout-total'>
                        <dt>Total</dt>
                        <dd>{priceFormat.format(pedido.total)}</dd>
                    </div>
                    {pedido.creditoUsado > 0 && (
                        <div>
                            <dt>Pagado con su crédito a favor</dt>
                            <dd>{priceFormat.format(pedido.creditoUsado)}</dd>
                        </div>
                    )}
                </dl>

                <InvoiceNote pedido={pedido} state={backState(location)} />

                <Link to={MY_ORDERS_PATH} className='checkout-keep-shopping'>Ver mis pedidos</Link>
                <Link to={catalogPath()} className='checkout-keep-shopping'>Seguir comprando</Link>
            </div>
        </main>
    )
}

// Contra entrega no tiene factura hasta que se pague, ni SINPE hasta que la tienda lo confirme (HU-32).
// Si se pagó y aun así no vino, la facturación no estaba disponible
function InvoiceNote({ pedido, state }) {
    if (pedido.factura) {
        return <Link to={invoicePath(pedido.numCarrito)} state={state} className='checkout-primary'>Ver la factura</Link>
    }

    if (pedido.pago.resultado === PENDIENTE) {
        return <p className='checkout-hint'>{avisoDeFacturaPendiente(pedido.metodoPago)}</p>
    }

    return pedido.pago.resultado === APROBADO
        ? <p className='checkout-emulated'>Su pago se aprobó, pero la factura todavía no se pudo emitir. Si no aparece en Mis pedidos, escríbanos.</p>
        : null
}

export default OrderConfirmation
