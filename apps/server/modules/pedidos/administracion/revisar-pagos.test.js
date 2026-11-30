import test from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { PedidosService } from "../pedidos.service.js";
import { PedidosController } from "../pedidos.controller.js";
import { crearRutasDePedidos } from "../pedidos.routes.js";
import { crearExigirRol, ROLES } from "../../../shared/http/autorizacion-por-rol.js";
import { manejadorDeErrores } from "../../../shared/http/manejador-de-errores.js";
import { EntradaInvalida, RecursoNoEncontrado, ReglaDeNegocioViolada } from "../../../shared/errores/errores-de-dominio.js";
import { EVENTOS } from "../../../shared/eventos/eventos-de-dominio.js";

const ANA = "ana@correo.test";
const ADMIN = "admin@dchobbies.test";
const COMO_ADMIN = { responsable: ADMIN };

// Escenario: el pedido 7 de Ana tiene un pago con SINPE por confirmar. La
// "base" solo guarda los cambios si la transacción termina bien.
function crearEscenario({ estadoDelPedido = "colocado", pagos } = {}) {
  const estado = {
    pagos: pagos ?? [{ numReferencia: "SIM-1", monto: 50, metodoPago: "sinpe_movil", estadoPago: "pendiente", numComprobante: "12345678" }],
    facturas: [],
  };
  const eventos = [];

  const servicio = new PedidosService({
    repositorio: {
      enTransaccion: async (trabajo) => {
        const copia = structuredClone(estado);
        try {
          return await trabajo({});
        } catch (error) {
          Object.assign(estado, copia);
          throw error;
        }
      },
      bloquearPedido: async (_c, correo, numCarrito) => (correo === ANA && numCarrito === 7 ? { canal: "web" } : null),
      historialDeEstados: async () => [{ estado: estadoDelPedido }],
      lineasDelPedido: async () => [{ sku: "LEG-001", cantidad: 1, precioUnitario: 44.25, tasaImpuesto: 13 }],
      obtenerParaAdministracion: async () => ({ estado: estadoDelPedido, subtotal: 0, impuesto: 0, costoEntrega: 0 }),
    },
    pagos: {
      bloquearDelPedido: async (_c, { numReferencia }) => structuredClone(estado.pagos.find((p) => p.numReferencia === numReferencia) ?? null),
      revisar: async (_c, { numReferencia, estadoPago, revisadoPor, motivoRechazo }) => {
        const pago = estado.pagos.find((p) => p.numReferencia === numReferencia);
        Object.assign(pago, { estadoPago, revisadoPor, motivoRechazo, fechaRevision: new Date() });
        return structuredClone(pago);
      },
      tienePendientes: async () => estado.pagos.some((p) => p.estadoPago === "pendiente"),
      listarPorPedido: async () => structuredClone(estado.pagos),
    },
    facturas: {
      buscarPorPedido: async () => estado.facturas[0] ?? null,
      obtenerEmisor: async () => ({ razonSocial: "DC Hobbies" }),
      registrar: async (_c, factura) => (estado.facturas.push(factura), factura),
    },
    facturacionElectronica: { emitir: async ({ numReferencia }) => ({ estado: "emitida", consecutivo: `FAC-${numReferencia}` }) },
    clientes: {
      datosParaFactura: async () => ({ nombre: "Ana Mora", cedula: "123456789" }),
      datosDeContacto: async () => null,
      creditoOtorgadoPorPedido: async () => 0,
    },
    productosParaVenta: async () => new Map([["LEG-001", { nombre: "Halcón" }]]),
    busDeEventos: { publicar: async (evento, datos) => eventos.push([evento, datos]) },
  });
  return { servicio, estado, eventos };
}

test("confirmar un SINPE lo deja aprobado con quién lo hizo y emite la factura", async () => {
  const { servicio, estado, eventos } = crearEscenario();

  const pedido = await servicio.confirmarPago(ANA, 7, "SIM-1", COMO_ADMIN);

  assert.equal(estado.pagos[0].estadoPago, "aprobado");
  assert.equal(estado.pagos[0].revisadoPor, ADMIN);
  assert.deepEqual(estado.facturas, [{ numFactura: "FAC-SIM-1", numReferencia: "SIM-1" }]);
  assert.equal(pedido.pagos[0].estadoPago, "aprobado");
  assert.deepEqual(eventos[0], [
    EVENTOS.PAGO_CONFIRMADO,
    {
      correoUsuario: ADMIN,
      entidad: "pago",
      entidadId: "SIM-1",
      valorAnterior: { estado: "pendiente" },
      valorNuevo: { estado: "aprobado", pedido: `${ANA}/7`, monto: 50, metodoPago: "sinpe_movil", numFactura: "FAC-SIM-1" },
    },
  ]);
});

test("«Pago recibido» en contra entrega usa la misma confirmación y emite su factura", async () => {
  const { servicio, estado } = crearEscenario({
    pagos: [{ numReferencia: "LOCAL-1", monto: 80, metodoPago: "contra_entrega", estadoPago: "pendiente", numComprobante: null }],
  });

  await servicio.confirmarPago(ANA, 7, "LOCAL-1", COMO_ADMIN);

  assert.equal(estado.pagos[0].estadoPago, "aprobado");
  assert.equal(estado.facturas.length, 1);
});

test("si al pedido le queda otro pago por confirmar, la factura espera", async () => {
  const { servicio, estado } = crearEscenario({
    pagos: [
      { numReferencia: "SIM-1", monto: 30, metodoPago: "sinpe_movil", estadoPago: "pendiente" },
      { numReferencia: "LOCAL-1", monto: 20, metodoPago: "efectivo", estadoPago: "pendiente" },
    ],
  });

  await servicio.confirmarPago(ANA, 7, "SIM-1", COMO_ADMIN);
  assert.equal(estado.facturas.length, 0);

  await servicio.confirmarPago(ANA, 7, "LOCAL-1", COMO_ADMIN);
  assert.deepEqual(estado.facturas.map((f) => f.numReferencia), ["LOCAL-1"]);
});

test("rechazar pide el motivo y lo deja en el pago, sin factura", async () => {
  const { servicio, estado, eventos } = crearEscenario();

  await assert.rejects(servicio.rechazarPago(ANA, 7, "SIM-1", {}, COMO_ADMIN), (error) => error instanceof EntradaInvalida && error.detalles.campos[0] === "motivo");
  await servicio.rechazarPago(ANA, 7, "SIM-1", { motivo: " El comprobante no aparece en la cuenta " }, COMO_ADMIN);

  assert.equal(estado.pagos[0].estadoPago, "rechazado");
  assert.equal(estado.pagos[0].motivoRechazo, "El comprobante no aparece en la cuenta");
  assert.equal(estado.facturas.length, 0);
  assert.equal(eventos.at(-1)[0], EVENTOS.PAGO_RECHAZADO);
  assert.equal(eventos.at(-1)[1].valorNuevo.motivo, "El comprobante no aparece en la cuenta");
});

test("un pago ya revisado no se revisa otra vez y nada cambia", async () => {
  const { servicio, estado, eventos } = crearEscenario();
  await servicio.confirmarPago(ANA, 7, "SIM-1", COMO_ADMIN);
  const publicados = eventos.length;

  await assert.rejects(servicio.rechazarPago(ANA, 7, "SIM-1", { motivo: "No llegó" }, COMO_ADMIN), ReglaDeNegocioViolada);
  assert.equal(estado.pagos[0].estadoPago, "aprobado");
  assert.equal(eventos.length, publicados);
});

test("el pago de un pedido cancelado no se confirma, pero sí se puede rechazar", async () => {
  const { servicio, estado } = crearEscenario({ estadoDelPedido: "cancelado" });

  await assert.rejects(servicio.confirmarPago(ANA, 7, "SIM-1", COMO_ADMIN), ReglaDeNegocioViolada);
  assert.equal(estado.pagos[0].estadoPago, "pendiente");

  await servicio.rechazarPago(ANA, 7, "SIM-1", { motivo: "El pedido se canceló" }, COMO_ADMIN);
  assert.equal(estado.pagos[0].estadoPago, "rechazado");
});

test("un pago o un pedido que no existe responde que no se encontró", async () => {
  const { servicio } = crearEscenario();

  await assert.rejects(servicio.confirmarPago(ANA, 7, "NO-EXISTE", COMO_ADMIN), RecursoNoEncontrado);
  await assert.rejects(servicio.confirmarPago(ANA, 9, "SIM-1", COMO_ADMIN), RecursoNoEncontrado);
});

test("confirmar y rechazar pagos es solo del administrador", async (t) => {
  const { servicio } = crearEscenario();
  const aplicacion = express();
  aplicacion.use(express.json());
  aplicacion.use((peticion, _respuesta, siguiente) => {
    const rol = peticion.get("x-rol");
    peticion.usuario = rol ? { correo: rol === ROLES.ADMINISTRADOR ? ADMIN : ANA, rol } : null;
    siguiente();
  });
  aplicacion.use("/api/pedidos", crearRutasDePedidos(new PedidosController({ servicio }), { exigirRol: crearExigirRol({ publicar: async () => {} }) }));
  aplicacion.use(manejadorDeErrores);
  const servidor = aplicacion.listen(0);
  await new Promise((resolver) => servidor.once("listening", resolver));
  t.after(() => new Promise((resolver) => servidor.close(resolver)));
  const base = `http://localhost:${servidor.address().port}/api/pedidos/admin/ana%40correo.test/7/pagos/SIM-1`;
  const enviar = (ruta, rol, cuerpo = {}) =>
    fetch(`${base}${ruta}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(rol ? { "x-rol": rol } : {}) },
      body: JSON.stringify(cuerpo),
    });

  assert.equal((await enviar("/confirmacion")).status, 401);
  assert.equal((await enviar("/confirmacion", ROLES.CLIENTE)).status, 403);
  assert.equal((await enviar("/rechazo", ROLES.ADMINISTRADOR)).status, 400);
  const confirmado = await enviar("/confirmacion", ROLES.ADMINISTRADOR);
  assert.equal(confirmado.status, 200);
  assert.equal((await confirmado.json()).datos.pagos[0].revisadoPor, ADMIN);
  assert.equal((await enviar("/confirmacion", ROLES.ADMINISTRADOR)).status, 409);
});

test("el listado del panel filtra los pedidos con pagos por confirmar", async () => {
  const { validarConsultaDePedidos } = await import("./validar-consulta-de-pedidos.js");

  assert.equal(validarConsultaDePedidos({ pago: "Pendiente" }).pago, "pendiente");
  assert.equal(validarConsultaDePedidos({}).pago, null);
  assert.throws(() => validarConsultaDePedidos({ pago: "regalado" }), (error) => error.detalles.campos.includes("pago"));
});
