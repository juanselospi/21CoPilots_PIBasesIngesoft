/**
 * Para las pruebas de los reportes contra la base de datos local. Si no hay
 * base, o no tiene los datos de prueba de volumen, la prueba se salta.
 */

import { configuracion } from "../../configuracion.js";
import { crearPool } from "../../shared/db/pool.js";

// Los datos de volumen (database/semillas/demo/05_volumen.sql) van de septiembre a noviembre
export const PERIODO_CON_VENTAS = Object.freeze({ desde: "2026-09-01", hasta: "2026-11-30" });

/** @returns el pool, o null si la prueba se saltó */
export async function conectarALaBase(t) {
  const pool = crearPool(configuracion.baseDeDatos);
  t.after(() => pool.end());
  try {
    const { rows } = await pool.query(
      `SELECT count(*) AS lineas FROM reportes.v_lineas_venta
        WHERE fecha >= $1::date AND fecha < $2::date + 1`,
      [PERIODO_CON_VENTAS.desde, PERIODO_CON_VENTAS.hasta]
    );
    if (Number(rows[0].lineas) > 0) return pool;
    t.skip("La base no tiene los datos de prueba de volumen (npm --prefix database run db:reset)");
  } catch {
    t.skip("No hay base de datos local (npm --prefix database run db:up)");
  }
  return null;
}

export const centavos = (monto) => Math.round(Number(monto) * 100);
