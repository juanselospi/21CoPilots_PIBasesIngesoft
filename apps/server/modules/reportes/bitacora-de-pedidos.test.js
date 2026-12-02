import test from "node:test";
import assert from "node:assert/strict";

import { ReportesService } from "./reportes.service.js";
import { ReportesRepository } from "./reportes.repository.js";
import { EntradaInvalida } from "../../shared/errores/errores-de-dominio.js";
import { configuracion } from "../../configuracion.js";
import { crearPool } from "../../shared/db/pool.js";

const PERIODO = { desde: "2026-11-01", hasta: "2026-11-30" };

const FILA = {
  fecha: "2026-11-23T19:49:15.000Z",
  numeroDePedido: "7",
  correoDelCliente: "ana@correo.test",
  usuario: "Empleado de prueba",
  correoDelUsuario: "empleado@dchobbies.test",
  cambio: "pedido_modificado",
  valorAnterior: { sku: "FUN-002", cantidad: 4, precioUnitario: 15.01 },
  valorNuevo: { sku: "FUN-002", cantidad: 3, precioUnitario: 15.01 },
};

function crearServicio(resultado = { filas: [FILA], totales: { cambios: 1, pedidosModificados: 1, usuarios: 1 } }) {
  const consultas = [];
  const repositorio = {
    bitacoraDePedidos: async (filtros) => {
      consultas.push(filtros);
      return resultado;
    },
  };
  return { servicio: new ReportesService({ repositorio }), consultas };
}

test("el reporte 10 sale en el menú con el filtro por usuario", () => {
  const { servicio } = crearServicio();

  assert.deepEqual(
    servicio.listar().find(({ clave }) => clave === "bitacora-de-pedidos"),
    { clave: "bitacora-de-pedidos", titulo: "Bitácora de modificaciones de pedidos", filtros: ["usuario"] }
  );
});

test("pasa el usuario en minúsculas y devuelve los cambios de la base", async () => {
  const { servicio, consultas } = crearServicio();

  const reporte = await servicio.generar("bitacora-de-pedidos", { ...PERIODO, usuario: " Empleado@DCHobbies.test " });

  assert.deepEqual(consultas, [{ ...PERIODO, usuario: "empleado@dchobbies.test" }]);
  assert.equal(reporte.mensaje, null);
  assert.deepEqual(reporte.filas, [FILA]);
  assert.deepEqual(reporte.totales, { cambios: 1, pedidosModificados: 1, usuarios: 1 });
});

test("sin cambios el mensaje habla de pedidos modificados, con o sin usuario", async () => {
  const { servicio } = crearServicio({ filas: [], totales: null });

  assert.equal(
    (await servicio.generar("bitacora-de-pedidos", PERIODO)).mensaje,
    "Ningún administrador modificó pedidos entre el 01/11/2026 y el 30/11/2026."
  );
  assert.equal(
    (await servicio.generar("bitacora-de-pedidos", { desde: "2026-11-03", hasta: "2026-11-03", usuario: "ana@dchobbies.test" })).mensaje,
    "ana@dchobbies.test no modificó pedidos el 03/11/2026."
  );
});

test("el usuario se indica con su correo y no acepta filtros de otros reportes", async () => {
  const { servicio } = crearServicio();

  await assert.rejects(servicio.generar("bitacora-de-pedidos", { ...PERIODO, usuario: "ana" }), (error) => {
    assert.ok(error instanceof EntradaInvalida);
    return true;
  });
  await assert.rejects(servicio.generar("bitacora-de-pedidos", { ...PERIODO, familia: "Legos" }), EntradaInvalida);
  await assert.rejects(servicio.generar("bitacora-de-pedidos", { usuario: "ana@dchobbies.test" }), EntradaInvalida);
});

/**
 * Contra la base: los registros se insertan en una transacción que se
 * deshace al final, porque la bitácora no deja borrar. El repositorio solo
 * usa query(), así que recibe la conexión de la transacción como pool.
 */
test("en la base: cada cambio de un administrador sale con su usuario, fecha y valores", async (t) => {
  const pool = crearPool(configuracion.baseDeDatos);
  let conexion;
  try {
    conexion = await pool.connect();
  } catch {
    await pool.end();
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
    return;
  }
  // En este orden: se deshace lo insertado, se suelta la conexión y se cierra el pool
  let enTransaccion = false;
  t.after(async () => {
    if (enTransaccion) await conexion.query("ROLLBACK");
    conexion.release();
    await pool.end();
  });

  // Un administrador, un empleado y un cliente que ya existan
  const { rows: cuentas } = await conexion.query(
    `SELECT (SELECT correo_usuario FROM admin.administrador WHERE es_propietario) AS propietario,
            (SELECT correo_usuario FROM admin.administrador WHERE NOT es_propietario LIMIT 1) AS empleado,
            (SELECT correo_usuario FROM clientes.cliente LIMIT 1) AS cliente`
  );
  const { propietario, empleado, cliente } = cuentas[0];
  if (!propietario || !empleado || !cliente) {
    t.skip("La base no tiene un propietario, un empleado y un cliente (npm --prefix database run db:reset)");
    return;
  }

  await conexion.query("BEGIN");
  enTransaccion = true;
  const registrar = (correo, fecha, evento, numCarrito, anterior, nuevo) =>
    conexion.query(
      `INSERT INTO admin.bitacora (correo_usuario, fecha, evento, entidad, entidad_id, valor_anterior, valor_nuevo)
       VALUES ($1, $2, $3, 'pedido', $4, $5::jsonb, $6::jsonb)`,
      [correo, fecha, evento, `${cliente}/${numCarrito}`, JSON.stringify(anterior), JSON.stringify(nuevo)]
    );

  // Un día del pasado sin otros registros; las horas son de Costa Rica (UTC-6)
  await registrar(empleado, "2025-03-10T08:00:00-06:00", "estado_pedido_cambiado", 901, { estado: "colocado" }, { estado: "procesado" });
  await registrar(empleado, "2025-03-10T09:00:00-06:00", "pedido_modificado", 901,
    { sku: "AAA-001", cantidad: 2, precioUnitario: 10 }, { sku: "AAA-001", cantidad: 1, precioUnitario: 10 });
  // Cancelar deja dos registros; solo debe salir la cancelación
  await registrar(propietario, "2025-03-10T10:00:00-06:00", "estado_pedido_cambiado", 902, { estado: "procesado" }, { estado: "cancelado" });
  await registrar(propietario, "2025-03-10T10:00:01-06:00", "pedido_cancelado", 902,
    { estado: "procesado" }, { estado: "cancelado", unidadesRepuestas: [{ sku: "AAA-001", cantidad: 1 }], creditoOtorgado: 0 });
  // Al final del día en Costa Rica, que ya es el 11 en UTC
  await registrar(empleado, "2025-03-10T23:30:00-06:00", "pedido_modificado", 903, null, { sku: "BBB-002", cantidad: 1, precioUnitario: 5 });
  // No salen: lo que hizo el cliente, un pedido nuevo y lo del día siguiente
  await registrar(cliente, "2025-03-10T11:00:00-06:00", "estado_pedido_cambiado", 904,
    { estado: "en_transito" }, { estado: "finalizado", confirmadoPorElCliente: true });
  await registrar(empleado, "2025-03-10T12:00:00-06:00", "pedido_creado_manual", 905, null, { canal: "whatsapp", total: 20 });
  await registrar(empleado, "2025-03-11T00:30:00-06:00", "pedido_modificado", 901, null, { sku: "CCC-003", cantidad: 1, precioUnitario: 1 });

  const repositorio = new ReportesRepository({ pool: conexion });
  const { filas, totales } = await repositorio.bitacoraDePedidos({ desde: "2025-03-10", hasta: "2025-03-10" });

  assert.deepEqual(
    filas.map(({ numeroDePedido, correoDelUsuario, cambio }) => [numeroDePedido, correoDelUsuario, cambio]),
    [
      ["903", empleado, "pedido_modificado"],
      ["902", propietario, "pedido_cancelado"],
      ["901", empleado, "pedido_modificado"],
      ["901", empleado, "estado_pedido_cambiado"],
    ]
  );
  assert.deepEqual(totales, { cambios: 4, pedidosModificados: 3, usuarios: 2 });

  const edicion = filas[2];
  assert.equal(edicion.correoDelCliente, cliente);
  assert.equal(new Date(edicion.fecha).toISOString(), "2025-03-10T15:00:00.000Z");
  assert.ok(edicion.usuario, "trae el nombre del usuario");
  assert.deepEqual(edicion.valorAnterior, { sku: "AAA-001", cantidad: 2, precioUnitario: 10 });
  assert.deepEqual(edicion.valorNuevo, { sku: "AAA-001", cantidad: 1, precioUnitario: 10 });
  assert.deepEqual(filas[1].valorNuevo.unidadesRepuestas, [{ sku: "AAA-001", cantidad: 1 }]);

  const delEmpleado = await repositorio.bitacoraDePedidos({ desde: "2025-03-10", hasta: "2025-03-10", usuario: empleado });
  assert.equal(delEmpleado.filas.length, 3);
  assert.ok(delEmpleado.filas.every(({ correoDelUsuario }) => correoDelUsuario === empleado));
  assert.deepEqual(delEmpleado.totales, { cambios: 3, pedidosModificados: 2, usuarios: 1 });

  const deOtroDia = await repositorio.bitacoraDePedidos({ desde: "2025-03-09", hasta: "2025-03-09" });
  assert.deepEqual(deOtroDia, { filas: [], totales: null });
});
