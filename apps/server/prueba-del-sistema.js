/**
 * Para las pruebas que corren el sistema completo contra la base local,
 * dentro de una transacción que se deshace al final, así no dejan nada
 * guardado. Si no hay base, la prueba se salta.
 */

import { crearAplicacion } from "./app.js";
import { componerSistema } from "./composicion.js";
import { configuracion } from "./configuracion.js";
import { crearPool } from "./shared/db/pool.js";

/**
 * node --test corre cada archivo en su propio proceso, así que dos pruebas
 * que cambian el catálogo dentro de su transacción pueden esperarse una a la
 * otra hasta chocar. Con este candado esperan su turno; se suelta solo al
 * terminar la transacción.
 */
export const esperarTurnoDePrueba = (conexion) => conexion.query("SELECT pg_advisory_xact_lock(7210)");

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

/**
 * Levanta el servidor sobre la transacción.
 * @returns `sql` para consultar dentro de la transacción y `entrar`, que inicia
 *   sesión y devuelve con qué hacer peticiones (o null si no pudo entrar); o
 *   null si la prueba se saltó
 */
export async function levantarSistemaEnTransaccion(t) {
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
  await esperarTurnoDePrueba(conexion);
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
