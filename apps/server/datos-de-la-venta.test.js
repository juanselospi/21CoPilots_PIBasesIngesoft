/**
 * HU-27: cada camino que crea o cambia líneas de un pedido deja en la línea
 * el nombre, la familia, el costo y los márgenes de ese momento (migración
 * 024). Corre el sistema completo contra la base local, dentro de una
 * transacción que se deshace al final, así no deja nada guardado. Si no hay
 * base o le faltan los datos de prueba, se salta.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { crearAplicacion } from "./app.js";
import { componerSistema } from "./composicion.js";
import { configuracion } from "./configuracion.js";
import { crearPool } from "./shared/db/pool.js";

const CLIENTE = { correo: "cliente@correo.test", contrasena: "Cliente123!" };
const ADMINISTRADOR = { correo: "admin@dchobbies.test", contrasena: "Admin123!" };

/**
 * Un pool que entrega siempre la misma conexión, ya dentro de una
 * transacción. Las transacciones del sistema pasan a ser savepoints dentro
 * de ella, así el ROLLBACK del final deshace todo.
 */
function poolEnTransaccion(conexion) {
  let siguiente = 0;
  let cerrado = false;
  // pg no quiere dos consultas a la vez en una conexión, y el bus guarda la bitácora en paralelo
  let cola = Promise.resolve();
  const consultar = (...argumentos) => {
    if (cerrado) return Promise.reject(new Error("La prueba ya terminó"));
    const resultado = cola.then(() => conexion.query(...argumentos));
    cola = resultado.catch(() => {});
    return resultado;
  };
  return {
    query: consultar,
    connect: async () => {
      const punto = `paso_${++siguiente}`;
      const traducir = { BEGIN: `SAVEPOINT ${punto}`, COMMIT: `RELEASE SAVEPOINT ${punto}`, ROLLBACK: `ROLLBACK TO SAVEPOINT ${punto}` };
      return {
        query: (sql, ...resto) => consultar(traducir[sql] ?? sql, ...resto),
        release: () => {},
      };
    },
    end: async () => {},
    cerrar: () => {
      cerrado = true;
    },
  };
}

async function levantar(t) {
  const pool = crearPool(configuracion.baseDeDatos);
  let conexion;
  try {
    conexion = await pool.connect();
  } catch {
    await pool.end();
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
    return null;
  }

  await conexion.query("BEGIN");
  const enTransaccion = poolEnTransaccion(conexion);
  const sistema = componerSistema(configuracion, { pool: enTransaccion });
  const servidor = crearAplicacion(sistema).listen(0);
  await new Promise((resolver) => servidor.once("listening", resolver));

  // En este orden: el pool no se puede cerrar mientras la conexión siga prestada
  t.after(async () => {
    servidor.closeAllConnections();
    await new Promise((resolver) => servidor.close(resolver));
    // Lo que el bus guarde después de responder (la bitácora) termina antes de deshacer
    await new Promise((resolver) => setTimeout(resolver, 50));
    enTransaccion.cerrar();
    await conexion.query("ROLLBACK");
    conexion.release();
    await pool.end();
  });

  const base = `http://localhost:${servidor.address().port}/api`;
  const entrar = async ({ correo, contrasena }) => {
    const respuesta = await fetch(`${base}/admin/sesion`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ correo, contrasena }),
    });
    if (respuesta.status !== 201) return null;
    const cookie = respuesta.headers.get("set-cookie").split(";")[0];
    return async (metodo, ruta, cuerpo) => {
      const otra = await fetch(`${base}${ruta}`, {
        method: metodo,
        headers: { "content-type": "application/json", cookie },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
      const texto = await otra.text();
      return { estado: otra.status, cuerpo: texto ? JSON.parse(texto) : null };
    };
  };
  return { sql: (texto, valores) => enTransaccion.query(texto, valores), entrar };
}

test("HU-27: compra, venta manual y edición guardan los datos del momento; las líneas viejas conservan los suyos", async (t) => {
  const contexto = await levantar(t);
  if (!contexto) return;
  const { sql, entrar } = contexto;

  // Tres productos con existencias de una familia de la que heredan el margen
  const { rows: productos } = await sql(
    `WITH candidatos AS (
       SELECT p.sku, p.categoria, p.item, count(*) OVER (PARTITION BY p.categoria) AS de_la_familia
         FROM catalogo.producto p
         JOIN catalogo.familia f ON f.nombre = p.categoria
        WHERE p.estado = 'activo' AND f.activa AND p.stock >= 5
          AND p.margen_ganancia IS NULL AND p.importacion IS NULL
     )
     SELECT sku, categoria FROM candidatos
      WHERE de_la_familia >= 3
        AND categoria = (SELECT min(categoria) FROM candidatos WHERE de_la_familia >= 3)
      ORDER BY item DESC`
  );
  const cliente = await entrar(CLIENTE);
  const administrador = await entrar(ADMINISTRADOR);
  if (productos.length < 3 || !cliente || !administrador) {
    t.skip("Faltan los datos de prueba (npm --prefix database run db:reset)");
    return;
  }
  const familia = productos[0].categoria;
  const [caro, medio, barato] = [productos[0].sku, productos[1].sku, productos.at(-1).sku];

  const { rows: [{ margen_ganancia: margenAntes }] } = await sql(
    `SELECT margen_ganancia FROM catalogo.familia WHERE nombre = $1`,
    [familia]
  );
  const linea = async (numCarrito, sku) => {
    const { rows } = await sql(
      `SELECT nombre_producto, familia, costo_unitario, margen_aplicado, margen_familia, cantidad_solicitada
         FROM pedidos.agrega WHERE correo_cliente = $1 AND num_carrito = $2 AND sku = $3`,
      [CLIENTE.correo, numCarrito, sku]
    );
    return rows[0] ?? null;
  };

  // 1. Compra en línea, con el carrito vacío para no arrastrar lo de las semillas
  await sql(
    `DELETE FROM pedidos.agrega a USING pedidos.carrito c
      WHERE c.correo_cliente = $1 AND c.estado_carrito = 'activo'
        AND a.correo_cliente = c.correo_cliente AND a.num_carrito = c.num_carrito`,
    [CLIENTE.correo]
  );
  assert.equal((await cliente("POST", "/pedidos/carrito/lineas", { sku: caro, cantidad: 1 })).estado, 201);
  const compra = await cliente("POST", "/pedidos", {
    modalidadEntrega: "mensajero",
    direccion: "Heredia",
    metodoPago: "tarjeta",
    datosTarjeta: { numero: "4111111111111111", nombre: "Cliente de Prueba", vencimiento: "12/30", cvv: "123" },
  });
  assert.equal(compra.estado, 201, JSON.stringify(compra.cuerpo));
  const enLinea = compra.cuerpo.datos.numCarrito;

  // 2. Venta manual
  const manual = await administrador("POST", "/pedidos/admin", {
    canal: "whatsapp",
    correoCliente: CLIENTE.correo,
    modalidadEntrega: "mensajero",
    direccion: "Heredia",
    metodoPago: "datafono",
    lineas: [{ sku: caro, cantidad: 1 }],
  });
  assert.equal(manual.estado, 201, JSON.stringify(manual.cuerpo));
  const venta = manual.cuerpo.datos.numCarrito;

  for (const numCarrito of [enLinea, venta]) {
    const guardada = await linea(numCarrito, caro);
    assert.equal(guardada.familia, familia);
    assert.ok(guardada.nombre_producto && Number(guardada.costo_unitario) > 0);
    assert.equal(guardada.margen_familia, margenAntes);
    assert.equal(guardada.margen_aplicado, margenAntes);
  }
  const antes = await linea(enLinea, caro);

  // 3. Sube el margen de la familia y se editan los dos pedidos
  await sql(`UPDATE catalogo.familia SET margen_ganancia = margen_ganancia + 10 WHERE nombre = $1`, [familia]);
  const margenDespues = (Number(margenAntes) + 10).toFixed(2);

  const ruta = (numCarrito) => `/pedidos/admin/${encodeURIComponent(CLIENTE.correo)}/${numCarrito}/lineas`;
  const agregada = await administrador("POST", ruta(enLinea), { sku: medio, cantidad: 1 });
  assert.equal(agregada.estado, 201, JSON.stringify(agregada.cuerpo));
  const cambiada = await administrador("PATCH", `${ruta(enLinea)}/${caro}`, { cantidad: 2 });
  assert.equal(cambiada.estado, 200, JSON.stringify(cambiada.cuerpo));
  const reemplazo = await administrador("POST", `${ruta(venta)}/${caro}/reemplazo`, { skuNuevo: barato });
  assert.equal(reemplazo.estado, 200, JSON.stringify(reemplazo.cuerpo));

  // La línea vieja cambió de cantidad pero conserva lo del día de la venta
  const editada = await linea(enLinea, caro);
  assert.equal(editada.cantidad_solicitada, 2);
  assert.deepEqual({ ...editada, cantidad_solicitada: 1 }, antes);

  // La agregada y la del reemplazo traen el margen nuevo
  assert.equal((await linea(enLinea, medio)).margen_familia, margenDespues);
  assert.equal((await linea(venta, caro)), null);
  const nueva = await linea(venta, barato);
  assert.equal(nueva.margen_familia, margenDespues);
  assert.equal(nueva.familia, familia);
});
