/**
 * PB-33: las existencias con las que se crea un producto quedan como un
 * ingreso inicial del historial, y el stock cuadra con ese historial. Corre
 * el sistema completo contra la base local, dentro de una transacción que se
 * deshace al final. Si no hay base o le faltan los datos de prueba, se salta.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { levantarSistemaEnTransaccion } from "../../prueba-del-sistema.js";

const ADMINISTRADOR = { correo: "admin@dchobbies.test", contrasena: "Admin123!" };

const productoNuevo = (sku, existencias) => ({
  sku,
  nombre: `Producto de prueba ${sku}`,
  categoria: "Legos",
  costoItem: 40,
  porcentajeImportacion: 10,
  margenGanancia: 30,
  existencias,
});

test("PB-33: crear un producto con 5 unidades deja un ingreso inicial de 5 y el stock cuadra con el historial", async (t) => {
  const contexto = await levantarSistemaEnTransaccion(t);
  if (!contexto) return;
  const { sql, entrar } = contexto;

  const administrador = await entrar(ADMINISTRADOR);
  const { rows: familias } = await sql(`SELECT 1 FROM catalogo.familia WHERE nombre = 'Legos'`);
  if (!administrador || familias.length === 0) {
    t.skip("Faltan los datos de prueba (npm --prefix database run db:reset)");
    return;
  }

  const creado = await administrador("POST", "/catalogo/productos", productoNuevo("PB33-001", 5));
  assert.equal(creado.estado, 201, JSON.stringify(creado.cuerpo));

  const { rows: movimientos } = await sql(
    `SELECT cantidad, tipo, costo_unitario, motivo, correo_administrador
       FROM inventario.producto_administra WHERE sku = 'PB33-001'`
  );
  assert.deepEqual(movimientos, [
    {
      cantidad: 5,
      tipo: "ingreso",
      costo_unitario: "40.00",
      motivo: "Existencias iniciales",
      correo_administrador: ADMINISTRADOR.correo,
    },
  ]);

  // El inventario valorizado sale del stock; tiene que ser la suma del historial
  const { rows: [cuadre] } = await sql(
    `SELECT p.stock, (SELECT sum(cantidad)::int FROM inventario.producto_administra WHERE sku = p.sku) AS historial
       FROM catalogo.producto p WHERE p.sku = 'PB33-001'`
  );
  assert.deepEqual(cuadre, { stock: 5, historial: 5 });

  // También se ve en el historial de movimientos del panel
  const historial = await administrador("GET", "/inventario/movimientos?sku=PB33-001");
  assert.equal(historial.estado, 200);
  assert.equal(historial.cuerpo.datos[0].motivo, "Existencias iniciales");
});

test("PB-33: un producto creado sin existencias no deja movimientos", async (t) => {
  const contexto = await levantarSistemaEnTransaccion(t);
  if (!contexto) return;
  const { sql, entrar } = contexto;

  const administrador = await entrar(ADMINISTRADOR);
  const { rows: familias } = await sql(`SELECT 1 FROM catalogo.familia WHERE nombre = 'Legos'`);
  if (!administrador || familias.length === 0) {
    t.skip("Faltan los datos de prueba (npm --prefix database run db:reset)");
    return;
  }

  const creado = await administrador("POST", "/catalogo/productos", productoNuevo("PB33-002", 0));
  assert.equal(creado.estado, 201, JSON.stringify(creado.cuerpo));

  const { rows } = await sql(
    `SELECT p.stock, (SELECT count(*)::int FROM inventario.producto_administra WHERE sku = p.sku) AS movimientos
       FROM catalogo.producto p WHERE p.sku = 'PB33-002'`
  );
  assert.deepEqual(rows, [{ stock: 0, movimientos: 0 }]);
});
