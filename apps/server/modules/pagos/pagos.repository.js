/**
 * Repositorio de pagos: cada intento de cobro de un pedido (RF-39, RF-40).
 *
 * Nunca recibe ni guarda datos de la tarjeta (RNF-09): solo la referencia
 * que devuelve la pasarela, el monto, el medio y el resultado. Un pago
 * pendiente (SINPE, contra entrega o efectivo) lo confirma o lo rechaza un
 * administrador, y queda quién, cuándo y por qué.
 */

const COLUMNAS = `num_referencia, fecha, monto, metodo_pago, estado_pago, num_comprobante,
                  confirmado_por, fecha_confirmacion, motivo_rechazo`;

export class PagosRepository {
  #pool;

  constructor({ pool }) {
    this.#pool = pool;
  }

  /** Dentro de la transacción del pedido, porque el pago apunta a él. */
  async registrar(cliente, { numReferencia, monto, metodoPago, estadoPago, correoCliente, numCarrito, numComprobante = null }) {
    const { rows } = await cliente.query(
      `INSERT INTO pagos.pago (num_referencia, monto, metodo_pago, estado_pago, correo_cliente, num_carrito, num_comprobante)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING fecha`,
      [numReferencia, monto, metodoPago, estadoPago, correoCliente, numCarrito, numComprobante]
    );
    return { numReferencia, monto, metodoPago, estadoPago, numComprobante, fecha: rows[0].fecha };
  }

  /** Un pago de ese pedido, bloqueado para revisarlo, o null si no es de ese pedido. */
  async bloquearDelPedido(cliente, { numReferencia, correoCliente, numCarrito }) {
    const { rows } = await cliente.query(
      `SELECT ${COLUMNAS}
         FROM pagos.pago
        WHERE num_referencia = $1 AND correo_cliente = $2 AND num_carrito = $3
          FOR UPDATE`,
      [numReferencia, correoCliente, numCarrito]
    );
    return rows[0] ? aPago(rows[0]) : null;
  }

  /** Confirma o rechaza un pago pendiente con quién lo hizo; la fecha la pone la base. */
  async revisar(cliente, { numReferencia, estadoPago, revisadoPor, motivoRechazo = null }) {
    const { rows } = await cliente.query(
      `UPDATE pagos.pago
          SET estado_pago = $2, confirmado_por = $3, fecha_confirmacion = now(), motivo_rechazo = $4
        WHERE num_referencia = $1 AND estado_pago = 'pendiente'
        RETURNING ${COLUMNAS}`,
      [numReferencia, estadoPago, revisadoPor, motivoRechazo]
    );
    return rows[0] ? aPago(rows[0]) : null;
  }

  /** Si al pedido todavía le queda algún pago por confirmar. */
  async tienePendientes(cliente, { correoCliente, numCarrito }) {
    const { rows } = await cliente.query(
      `SELECT 1 FROM pagos.pago WHERE correo_cliente = $1 AND num_carrito = $2 AND estado_pago = 'pendiente' LIMIT 1`,
      [correoCliente, numCarrito]
    );
    return rows.length > 0;
  }

  /** Los pagos de un pedido, el más reciente primero. */
  async listarPorPedido(correoCliente, numCarrito) {
    const { rows } = await this.#pool.query(
      `SELECT ${COLUMNAS}
         FROM pagos.pago
        WHERE correo_cliente = $1 AND num_carrito = $2
        ORDER BY fecha DESC`,
      [correoCliente, numCarrito]
    );
    return rows.map(aPago);
  }

  /** Lo que se cobró del pedido: la suma de sus pagos aprobados. */
  async montoAprobado(correoCliente, numCarrito, cliente = this.#pool) {
    const { rows } = await cliente.query(
      `SELECT coalesce(sum(monto), 0) AS monto
         FROM pagos.pago
        WHERE correo_cliente = $1 AND num_carrito = $2 AND estado_pago = 'aprobado'`,
      [correoCliente, numCarrito]
    );
    return Number(rows[0].monto);
  }
}

const aPago = (fila) => ({
  numReferencia: fila.num_referencia,
  fecha: fila.fecha,
  monto: Number(fila.monto),
  metodoPago: fila.metodo_pago,
  estadoPago: fila.estado_pago,
  numComprobante: fila.num_comprobante,
  revisadoPor: fila.confirmado_por,
  fechaRevision: fila.fecha_confirmacion,
  motivoRechazo: fila.motivo_rechazo,
});
