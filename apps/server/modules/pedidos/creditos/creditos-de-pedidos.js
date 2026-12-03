/**
 * Crédito a favor cuando se le quita algo a un pedido ya pagado: no se
 * devuelve dinero, queda como saldo del cliente para otra compra.
 *
 * Nunca se acredita más de lo que se cobró por el pedido, contando los
 * créditos que ya se dieron por él y lo que todavía sigue en el pedido.
 * Así un producto que el administrador agregó después (y no se cobró) no
 * genera crédito al quitarlo.
 */

export class CreditosDePedidos {
  #pagos;
  #clientes;

  constructor({ pagos, clientes }) {
    this.#pagos = pagos;
    this.#clientes = clientes;
  }

  /**
   * Dentro de la transacción del cambio al pedido.
   * @returns el monto acreditado, 0 si el pedido no estaba pagado
   */
  async otorgar(cliente, { correo, numCarrito, monto, motivo, valorQueSigue = 0 }) {
    const cobrado = await this.#pagos.montoAprobado(correo, numCarrito, cliente);
    if (cobrado <= 0) return 0;

    const yaAcreditado = await this.#clientes.creditoOtorgadoPorPedido(correo, numCarrito, cliente);
    const credito = redondear(Math.min(monto, cobrado - yaAcreditado - valorQueSigue));
    if (credito <= 0) return 0;

    await this.#clientes.otorgarCreditoEnTransaccion(cliente, { correo, numCarrito, monto: credito, motivo });
    return credito;
  }

  // Lo cobrado por el pedido y lo que ya se le devolvio como credito, para los montos del panel
  async saldoDelPedido(cliente, { correo, numCarrito }) {
    const cobrado = await this.#pagos.montoAprobado(correo, numCarrito, cliente);
    const acreditado = await this.#clientes.creditoOtorgadoPorPedido(correo, numCarrito, cliente);
    return { cobrado, acreditado };
  }
}

/**
 * Lo que falta cobrar de un pedido que ya tiene algo pagado, porque después se le agregaron
 * productos o unidades. Es la misma cuenta de la vista previa: lo pagado que no se devolvió como
 * crédito cubre parte del valor de las líneas y el resto falta cobrarlo. Un pedido sin nada pagado
 * (contra entrega, SINPE por confirmar) o cancelado no tiene diferencia.
 *
 * Hasta un centavo por unidad no cuenta: el checkout cobra el precio final del catálogo y aquí se
 * recalcula con el precio sin impuesto y la tasa, y con algunos productos difieren por un centavo.
 * Es la misma tolerancia del panel (saldoDelPedido); se quita cuando la línea guarde el precio
 * cobrado (SCRUM-230).
 * @param valor lo que valen las líneas con el precio que se pagó, más el envío
 * @param unidades cuántas unidades tiene el pedido
 */
export function diferenciaPorCobrar({ estado, valor, pagado, acreditado, unidades = 0 }) {
  if (estado === "cancelado" || !(pagado > 0)) return 0;
  const falta = Math.max(0, redondear(valor - (pagado - acreditado)));
  return falta <= redondear(unidades * 0.01) ? 0 : falta;
}

const redondear = (monto) => Math.round((monto + Number.EPSILON) * 100) / 100;
