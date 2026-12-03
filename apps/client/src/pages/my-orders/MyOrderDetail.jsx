import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import './MyOrders.css'
import { OrderStatusChip, PaymentStatusChip } from '../orders/OrderChips.jsx'
import BackButton from '../../components/back-button/BackButton.jsx'
import ConfirmDialog from '../../components/confirm-dialog/ConfirmDialog.jsx'
import ModalPresence from '../../components/modal-presence/ModalPresence.jsx'
import { priceFormat } from '../../components/product-card/productFormat.js'
import { confirmarRecibido, obtenerMiPedido } from '../../api/pedidos.js'
import { useRecursoRemoto } from '../../hooks/useRecursoRemoto.js'
import { MY_ORDERS_PATH, backState, invoicePath } from '../../routes.js'
import { nombreDelMetodo } from '../../utils/checkout.js'
import { lineaDeTiempo } from '../../utils/misPedidos.js'
import { textoDeLaDireccion } from '../../utils/direccion.js'
import { APROBADO, RECHAZADO, avisoSinFactura } from '../../utils/pagos.js'
import { MODALIDADES } from '../../utils/pedidosAdmin.js'

const dateFormat = new Intl.DateTimeFormat('es-CR', { dateStyle: 'long', timeStyle: 'short' })

// Detalle de un pedido del cliente: seguimiento, entrega, lineas, pagos y el enlace a la factura.
// Lo unico que el cliente puede hacer es avisar que le llego un pedido en camino, cancelar lo hace el administrador.
// Si el pedido no es suyo el servidor responde 404 y sale su mensaje
function MyOrderDetail() {
    const { numCarrito } = useParams()
    const pedido = useRecursoRemoto((signal) => obtenerMiPedido(numCarrito, { signal }), [numCarrito])

    return (
        <main className='my-orders'>
            <div>
                <BackButton fallback={MY_ORDERS_PATH} label='Volver a mis pedidos' />
            </div>

            {pedido.cargando && <p className='my-orders-card my-orders-status' role='status'>Cargando el pedido…</p>}

            {pedido.error && (
                <div className='my-orders-card my-orders-status my-orders-status-error' role='alert'>
                    <p>{pedido.error}</p>
                    <button type='button' className='my-orders-button' onClick={pedido.recargar}>Reintentar</button>
                </div>
            )}

            {pedido.datos && <OrderInfo key={pedido.datos.numCarrito} pedido={pedido.datos} />}
        </main>
    )
}

function OrderInfo({ pedido: inicial }) {
    const [pedido, setPedido] = useState(inicial)
    const [confirming, setConfirming] = useState(false)
    const [notice, setNotice] = useState(null)
    const timeline = lineaDeTiempo(pedido.historial)

    // El servidor responde el pedido como quedo, asi no hay que volver a pedirlo
    const confirmReceived = async () => {
        setPedido(await confirmarRecibido(pedido.numCarrito))
        setConfirming(false)
        setNotice('Gracias por avisar. Su pedido quedó como entregado.')
    }

    return (
        <article className='my-orders-card my-orders-detail'>
            <header className='my-orders-detail-header'>
                <div>
                    <h1 className='my-orders-title'>Pedido n.º {pedido.numCarrito}</h1>
                    <p>{dateFormat.format(new Date(pedido.fecha))}</p>
                </div>
                <OrderStatusChip estado={pedido.estado} />
            </header>

            {timeline.length > 0 && (
                <section>
                    <h2>Seguimiento</h2>
                    <ol className='my-orders-timeline'>
                        {timeline.map(({ estado, nombre, fecha }, index) => (
                            <li
                                key={`${estado}-${fecha}`}
                                className={index === timeline.length - 1 ? 'my-orders-timeline-current' : undefined}
                            >
                                <strong>{nombre}</strong>
                                <span>{dateFormat.format(new Date(fecha))}</span>
                            </li>
                        ))}
                    </ol>

                    {pedido.puedeConfirmarRecibido && (
                        <button type='button' className='my-orders-button' onClick={() => setConfirming(true)}>
                            Recibí mi pedido
                        </button>
                    )}
                    {notice && <p className='my-orders-notice-ok' role='status'>{notice}</p>}
                </section>
            )}

            <section>
                <h2>Entrega</h2>
                <p>{MODALIDADES[pedido.modalidadEntrega] ?? pedido.modalidadEntrega}</p>
                {pedido.direccion && <p>{textoDeLaDireccion(pedido.direccion)}</p>}
            </section>

            <section>
                <h2>Productos</h2>
                {/* En celular la tabla se desplaza sola y no estira la pagina */}
                <div className='my-orders-table-wrapper'>
                    <table className='my-orders-table'>
                        <thead>
                            <tr>
                                <th scope='col'>Producto</th>
                                <th scope='col'>Cantidad</th>
                                <th scope='col'>Precio sin impuesto</th>
                                <th scope='col'>Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pedido.lineas.map((linea) => (
                                <tr key={linea.sku}>
                                    <td>{linea.nombre}</td>
                                    <td>{linea.cantidad}</td>
                                    <td>{priceFormat.format(linea.precioUnitario)}</td>
                                    <td>{priceFormat.format(linea.subtotal)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <dl className='my-orders-totals'>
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
                    <div className='my-orders-total'>
                        <dt>Total</dt>
                        <dd>{priceFormat.format(pedido.total)}</dd>
                    </div>
                </dl>
            </section>

            <section>
                <h2>Pagos</h2>
                {pedido.pagos.length === 0 ? <p>Este pedido no tiene pagos registrados.</p> : (
                    <ul className='my-orders-payments'>
                        {pedido.pagos.map((pago) => (
                            <li key={pago.numReferencia}>
                                <span>
                                    <strong>{nombreDelMetodo(pago.metodoPago)}</strong>
                                    <span>{dateFormat.format(new Date(pago.fecha))}</span>
                                    {pago.numComprobante && <span>Comprobante {pago.numComprobante}</span>}
                                    {pago.estadoPago === APROBADO && pago.fechaRevision && (
                                        <span>Confirmado el {dateFormat.format(new Date(pago.fechaRevision))}</span>
                                    )}
                                    {pago.estadoPago === RECHAZADO && pago.motivoRechazo && (
                                        <span className='my-orders-payment-reason'>Motivo: {pago.motivoRechazo}</span>
                                    )}
                                </span>
                                <PaymentStatusChip estadoPago={pago.estadoPago} metodoPago={pago.metodoPago} />
                                <span className='my-orders-row-total'>{priceFormat.format(pago.monto)}</span>
                            </li>
                        ))}
                    </ul>
                )}

                {pedido.creditoOtorgado > 0 && (
                    <p className='my-orders-credit'>
                        Se le acreditó {priceFormat.format(pedido.creditoOtorgado)} a favor por este pedido.
                    </p>
                )}
            </section>

            <InvoiceLink pedido={pedido} />

            <ModalPresence>
                {confirming && (
                    <ConfirmDialog
                        title='¿Ya le llegó el pedido?'
                        message={`El pedido ${pedido.numCarrito} va a quedar como entregado y no se puede deshacer.`}
                        confirmLabel='Sí, ya me llegó'
                        busyLabel='Confirmando…'
                        cancelLabel='Todavía no'
                        onConfirm={confirmReceived}
                        onCancel={() => setConfirming(false)}
                    />
                )}
            </ModalPresence>
        </article>
    )
}

// Contra entrega no tiene factura hasta que se pague, ni SINPE hasta que la tienda lo confirme (HU-32),
// por eso a veces solo sale el aviso
function InvoiceLink({ pedido }) {
    const location = useLocation()

    if (pedido.factura) {
        return (
            <Link to={invoicePath(pedido.numCarrito)} state={backState(location)} className='my-orders-button my-orders-invoice'>
                Ver la factura
            </Link>
        )
    }

    return <p className='my-orders-note'>{avisoSinFactura(pedido.pagos)}</p>
}

export default MyOrderDetail
