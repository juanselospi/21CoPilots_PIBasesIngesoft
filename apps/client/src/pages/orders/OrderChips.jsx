import { CircleCheck, CircleDot, CircleX, Clock, CreditCard, HandCoins, PackageCheck, TriangleAlert, Truck } from 'lucide-react'
import { priceFormat } from '../../components/product-card/productFormat.js'
import { ESTADOS } from '../../utils/pedidosAdmin.js'
import { nombreDelEstadoDePago } from '../../utils/pagos.js'

// Un chip siempre lleva palabra e icono, nunca solo el color
const estadoChips = {
    colocado: { className: 'chip', Icon: CircleDot },
    procesado: { className: 'chip chip-info', Icon: PackageCheck },
    en_transito: { className: 'chip chip-aviso', Icon: Truck },
    finalizado: { className: 'chip chip-ok', Icon: CircleCheck },
    cancelado: { className: 'chip chip-error', Icon: CircleX },
    en_disputa: { className: 'chip chip-error', Icon: TriangleAlert },
}

const pagoChips = {
    aprobado: { className: 'chip chip-ok', Icon: CircleCheck },
    pendiente: { className: 'chip chip-aviso', Icon: Clock },
    rechazado: { className: 'chip chip-error', Icon: CircleX },
}
const sinPago = { className: 'chip', Icon: CreditCard }

export function OrderStatusChip({ estado }) {
    const { className, Icon } = estadoChips[estado] ?? estadoChips.colocado
    return <span className={className}><Icon size={16} aria-hidden='true' />{ESTADOS[estado] ?? estado}</span>
}

// `porCobrar` es lo que falta cobrar de un pedido ya pagado: en el detalle sale de diferenciaPorCobrar
// y en el listado lo manda el servidor (`diferenciaPorCobrar`), con la misma cuenta. Con el último pago
// aprobado y una diferencia sin cobrar, el chip no dice «Pagado»: no hay pago que confirmar, hay que
// pedirle el dinero al cliente. Si el último pago está pendiente, manda ese: confirmarlo cubre la diferencia.
// Con `metodoPago` un pago pendiente dice si falta confirmarlo o se paga contra entrega (HU-32)
export function PaymentStatusChip({ estadoPago, metodoPago, porCobrar = 0 }) {
    if (estadoPago === 'aprobado' && porCobrar > 0) {
        return (
            <span className='chip chip-aviso'>
                <HandCoins size={16} aria-hidden='true' />Falta cobrar {priceFormat.format(porCobrar)}
            </span>
        )
    }
    const { className, Icon } = pagoChips[estadoPago] ?? sinPago
    return <span className={className}><Icon size={16} aria-hidden='true' />{nombreDelEstadoDePago(estadoPago, metodoPago)}</span>
}
