import { useId, useState } from 'react'
import { Lock } from 'lucide-react'
import ConfirmDialog from '../../components/confirm-dialog/ConfirmDialog.jsx'
import Notice from '../../components/notice/Notice.jsx'
import QuantityStepper from '../../components/quantity-stepper/QuantityStepper.jsx'
import { priceFormat } from '../../components/product-card/productFormat.js'
import {
    agregarLineaAlPedido, cambiarCantidadDeLinea, quitarLineaDelPedido, reemplazarLineaDelPedido,
} from '../../api/pedidos.js'
import { useMontosDelCambio } from '../../hooks/usePedidosAdmin.js'
import { aCantidad } from '../../utils/carrito.js'
import { estaPagado, motivoSinEdicion, precioPagado, resumenDeMontos } from '../../utils/pedidosAdmin.js'
import OrderChangeAmounts from './OrderChangeAmounts.jsx'
import OrderProductPicker from './OrderProductPicker.jsx'
import ModalPresence from '../../components/modal-presence/ModalPresence.jsx'

const unidades = (cantidad) => (cantidad === 1 ? '1 unidad' : `${cantidad} unidades`)

// Productos del pedido y su edición (HU-17). Si el estado no la permite, los controles quedan
// bloqueados con el motivo. Cada cambio pasa por un diálogo que muestra antes los montos (HU-31).
// `onEdit` hace el cambio y devuelve sus montos ya guardados.
function OrderLines({ order, busy, onEdit }) {
    const [notice, setNotice] = useState(null)
    const [changing, setChanging] = useState(null)
    const [removing, setRemoving] = useState(null)
    const [replacing, setReplacing] = useState(null)
    const [adding, setAdding] = useState(false)
    const reasonId = useId()

    const { correoCliente: correo, numCarrito, lineasEditables: editable } = order
    const paid = estaPagado(order)
    const blockedBy = editable ? undefined : motivoSinEdicion(order.estado)

    // El aviso repite los montos que se vieron en el diálogo, ya con lo que quedó guardado
    const edit = async (request, message) => {
        setNotice(null)
        const montos = await onEdit(request)
        setNotice({ key: Date.now(), text: montos ? `${message} ${resumenDeMontos(montos)}` : message })
    }

    const confirmChange = async () => {
        const { line: { sku, nombre }, cantidad } = changing
        await edit(() => cambiarCantidadDeLinea(correo, numCarrito, sku, cantidad), `Cantidad de ${nombre} actualizada a ${cantidad}.`)
        setChanging(null)
    }

    const confirmRemove = async () => {
        const { sku, nombre } = removing
        await edit(() => quitarLineaDelPedido(correo, numCarrito, sku), `Se quitó ${nombre} del pedido.`)
        setRemoving(null)
    }

    const confirmAdd = async ({ sku, nombre, cantidad }) => {
        await edit(() => agregarLineaAlPedido(correo, numCarrito, { sku, cantidad }), `Se agregó ${nombre} al pedido.`)
        setAdding(false)
    }

    const confirmReplace = async ({ sku, nombre }) => {
        await edit(() => reemplazarLineaDelPedido(correo, numCarrito, replacing.sku, sku), `${replacing.nombre} se reemplazó por ${nombre}.`)
        setReplacing(null)
    }

    return (
        <>
            <div className='order-lines-header'>
                <h2>Productos</h2>
                <button
                    type='button'
                    className='products-button'
                    disabled={!editable || busy}
                    title={blockedBy}
                    aria-describedby={editable ? undefined : reasonId}
                    onClick={() => setAdding(true)}
                >
                    Agregar producto
                </button>
            </div>

            {!editable && (
                <p id={reasonId} className='order-lines-blocked'>
                    <Lock size={16} aria-hidden='true' />
                    {blockedBy}
                </p>
            )}
            {editable && paid && (
                <p className='orders-secondary'>
                    Pedido pagado: antes de confirmar cada cambio se muestra el crédito exacto que queda a favor del cliente o lo que falta cobrar.
                </p>
            )}
            {notice && (
                <Notice key={notice.key} type='success' onClose={() => setNotice(null)}>{notice.text}</Notice>
            )}

            <div className='product-table-wrapper'>
                <table className='product-table'>
                    <thead>
                        <tr>
                            <th scope='col'>Código</th>
                            <th scope='col'>Producto</th>
                            <th scope='col' className='product-table-number'>Cantidad</th>
                            <th scope='col' className='product-table-number'>Precio</th>
                            <th scope='col' className='product-table-number'>Subtotal</th>
                            <th scope='col' className='product-table-number'>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {order.lineas.map((line) => (
                            // Con la key el campo vuelve a la cantidad guardada cuando esta cambia
                            <OrderLine
                                key={`${line.sku}-${line.cantidad}`}
                                line={line}
                                busy={busy}
                                blockedBy={blockedBy}
                                reasonId={editable ? undefined : reasonId}
                                onSave={(cantidad) => setChanging({ line, cantidad })}
                                onRemove={setRemoving}
                                onReplace={setReplacing}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            <ModalPresence>
                {changing && (
                    <LineChangeDialog
                        title={`¿Cambiar la cantidad de ${changing.line.nombre}?`}
                        message={`De ${unidades(changing.line.cantidad)} a ${unidades(changing.cantidad)}. ${
                            changing.cantidad > changing.line.cantidad
                                ? 'Las unidades de más salen del inventario.'
                                : 'Las unidades de menos vuelven al inventario.'
                        }`}
                        confirmLabel='Cambiar cantidad'
                        busyLabel='Guardando…'
                        previewKey={[changing.line.sku, changing.cantidad]}
                        preview={(signal) => cambiarCantidadDeLinea(correo, numCarrito, changing.line.sku, changing.cantidad, { vistaPrevia: true, signal })}
                        onConfirm={confirmChange}
                        onCancel={() => setChanging(null)}
                    />
                )}
            </ModalPresence>

            <ModalPresence>
                {removing && (
                    <LineChangeDialog
                        title={`¿Quitar ${removing.nombre}?`}
                        message={`${removing.cantidad === 1 ? 'La unidad vuelve' : `Las ${removing.cantidad} unidades vuelven`} al inventario.`}
                        confirmLabel='Quitar del pedido'
                        busyLabel='Quitando…'
                        previewKey={[removing.sku]}
                        preview={(signal) => quitarLineaDelPedido(correo, numCarrito, removing.sku, { vistaPrevia: true, signal })}
                        onConfirm={confirmRemove}
                        onCancel={() => setRemoving(null)}
                    />
                )}
            </ModalPresence>

            <ModalPresence>
                {adding && (
                    <OrderProductPicker
                        title='Agregar producto'
                        description='El producto entra al pedido con el precio de hoy.'
                        lines={order.lineas}
                        askQuantity
                        confirmLabel='Agregar al pedido'
                        busyLabel='Agregando…'
                        preview={({ sku, cantidad }, signal) =>
                            agregarLineaAlPedido(correo, numCarrito, { sku, cantidad }, { vistaPrevia: true, signal })}
                        onConfirm={confirmAdd}
                        onCancel={() => setAdding(false)}
                    />
                )}
            </ModalPresence>

            <ModalPresence>
                {replacing && (
                    <OrderProductPicker
                        title={`Reemplazar ${replacing.nombre}`}
                        description={`Se pagó ${priceFormat.format(precioPagado(replacing))} por unidad, con impuesto: solo aparecen productos de ese precio o menos. La línea conserva el precio pagado y ${replacing.cantidad === 1 ? 'su unidad' : `sus ${replacing.cantidad} unidades`}; no se cobra ni se devuelve la diferencia.`}
                        lines={order.lineas}
                        maxPrice={precioPagado(replacing)}
                        confirmLabel='Reemplazar producto'
                        busyLabel='Reemplazando…'
                        preview={({ sku }, signal) =>
                            reemplazarLineaDelPedido(correo, numCarrito, replacing.sku, sku, { vistaPrevia: true, signal })}
                        onConfirm={confirmReplace}
                        onCancel={() => setReplacing(null)}
                    />
                )}
            </ModalPresence>
        </>
    )
}

// Confirmación de cambiar la cantidad o quitar una línea, con los montos del cambio. No deja confirmar
// mientras se calculan ni si el servidor ya dijo que el cambio no se puede hacer.
function LineChangeDialog({ preview, previewKey, ...dialog }) {
    const amounts = useMontosDelCambio(preview, previewKey)
    return (
        <ConfirmDialog {...dialog} cancelLabel='Volver' confirmDisabled={amounts.cargando || Boolean(amounts.error)}>
            <OrderChangeAmounts preview={amounts} />
        </ConfirmDialog>
    )
}

// Una línea con sus controles. La cantidad se guarda con un botón y no al tocar el selector: en un
// pedido pagado, bajarla deja un crédito que volver a subirla no deshace. «Guardar» abre la confirmación
// con los montos, y si el cambio falla el error se queda en ese diálogo.
function OrderLine({ line, busy, blockedBy, reasonId, onSave, onRemove, onReplace }) {
    const [draft, setDraft] = useState(String(line.cantidad))

    const blocked = Boolean(blockedBy)
    const quantity = aCantidad(draft)
    const changed = quantity !== line.cantidad

    return (
        <tr>
            <td className='product-table-sku codigo'>{line.sku}</td>
            <td>{line.nombre}</td>
            <td className='product-table-number order-line-quantity'>
                <QuantityStepper
                    // Bloqueada muestra lo guardado, no lo que se estaba por cambiar
                    value={blocked ? String(line.cantidad) : draft}
                    onType={setDraft}
                    onStep={(next) => setDraft(String(next))}
                    onDone={() => setDraft(String(quantity))}
                    disabled={blocked}
                    busy={busy}
                    inputAttributes={{
                        'aria-label': `Cantidad de ${line.nombre}`,
                        'aria-describedby': reasonId,
                    }}
                />
            </td>
            <td className='product-table-number'>{priceFormat.format(line.precioUnitario)}</td>
            <td className='product-table-number'>{priceFormat.format(line.subtotal)}</td>
            <td className='product-table-number'>
                <div className='order-line-actions'>
                    {changed && !blocked ? (
                        <>
                            <button type='button' className='products-button products-button-primary' disabled={busy} onClick={() => onSave(quantity)}>
                                Guardar
                            </button>
                            <button type='button' className='products-button' disabled={busy} onClick={() => setDraft(String(line.cantidad))}>
                                Descartar
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type='button'
                                className='products-button'
                                disabled={blocked || busy}
                                title={blockedBy}
                                aria-label={`Reemplazar ${line.nombre}`}
                                aria-describedby={reasonId}
                                onClick={() => onReplace(line)}
                            >
                                Reemplazar
                            </button>
                            <button
                                type='button'
                                className='products-button order-button-cancel'
                                disabled={blocked || busy}
                                title={blockedBy}
                                aria-label={`Quitar ${line.nombre}`}
                                aria-describedby={reasonId}
                                onClick={() => onRemove(line)}
                            >
                                Quitar
                            </button>
                        </>
                    )}
                </div>
            </td>
        </tr>
    )
}

export default OrderLines
