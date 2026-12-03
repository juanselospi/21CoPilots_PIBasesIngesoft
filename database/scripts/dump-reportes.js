// Genera database/reportes.sql: las vistas de los reportes y las funciones y
// triggers que guardan los datos que esas vistas leen (entregable "scripts de
// las vistas y funciones de los reportes" del curso).
//   npm run db:dump:reportes
//
// Se lee de la base, así que refleja exactamente lo que producen las migraciones.
// El archivo se puede volver a ejecutar sobre una base migrada: todo usa
// CREATE OR REPLACE. Regenérelo junto con schema.sql (npm run db:dump).
const fs = require('fs');
const path = require('path');
const { DB_DIR, connect } = require('./lib');

const out = path.join(DB_DIR, 'reportes.sql');

// Funciones propias del modelo: todas menos las de extensiones (pgcrypto)
const FUNCIONES = `
  SELECT n.nspname AS esquema, p.proname AS nombre,
         pg_get_functiondef(p.oid) AS definicion,
         obj_description(p.oid, 'pg_proc') AS comentario,
         pg_get_function_identity_arguments(p.oid) AS argumentos
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
     AND NOT EXISTS (SELECT 1 FROM pg_depend d
                      WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e')
   ORDER BY n.nspname, p.proname`;

// Vistas del esquema reportes con las vistas de las que depende cada una
const VISTAS = `
  SELECT c.oid, c.relname AS nombre,
         pg_get_viewdef(c.oid, true) AS definicion,
         obj_description(c.oid, 'pg_class') AS comentario,
         coalesce((SELECT array_agg(DISTINCT d.refobjid::int)
                     FROM pg_rewrite r
                     JOIN pg_depend d ON d.classid = 'pg_rewrite'::regclass AND d.objid = r.oid
                     JOIN pg_class rc ON rc.oid = d.refobjid AND rc.relkind = 'v'
                    WHERE r.ev_class = c.oid AND d.refobjid <> c.oid), '{}') AS depende
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'reportes' AND c.relkind = 'v'
   ORDER BY c.relname`;

// Triggers que llaman a esas funciones (no los internos de las llaves foráneas)
const TRIGGERS = `
  SELECT t.tgname AS nombre, n.nspname || '.' || c.relname AS tabla,
         pg_get_triggerdef(t.oid, true) AS definicion
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE NOT t.tgisinternal
   ORDER BY n.nspname, c.relname, t.tgname`;

const literal = (s) => `'${s.replace(/'/g, "''")}'`;

// Orden en que se pueden crear las vistas: cada una después de las que lee
function ordenar(vistas) {
  const pendientes = new Map(vistas.map((v) => [v.oid, v]));
  const orden = [];
  while (pendientes.size) {
    const lista = [...pendientes.values()].filter((v) => v.depende.every((d) => !pendientes.has(d)));
    if (!lista.length) throw new Error('Las vistas de reportes tienen una dependencia circular');
    for (const v of lista) { orden.push(v); pendientes.delete(v.oid); }
  }
  return orden;
}

function seccion(titulo) {
  return `\n-- ---------------------------------------------------------------------\n-- ${titulo}\n-- ---------------------------------------------------------------------\n`;
}

async function main() {
  const client = await connect();
  try {
    const funciones = (await client.query(FUNCIONES)).rows;
    const vistas = ordenar((await client.query(VISTAS)).rows);
    const triggers = (await client.query(TRIGGERS)).rows;

    let sql =
      '-- =====================================================================\n' +
      '-- Vistas de los reportes y funciones de integridad de DC Hobbies\n' +
      '-- GENERADO AUTOMÁTICAMENTE con `npm run db:dump:reportes`. No lo edite a\n' +
      '-- mano: los cambios se hacen con migraciones en database/migraciones/.\n' +
      '-- Requiere las tablas de schema.sql. Se puede volver a ejecutar.\n' +
      '-- =====================================================================\n';

    sql += seccion(`1. Funciones (${funciones.length})`);
    for (const f of funciones) {
      sql += `\n${f.definicion.trim()};\n`;
      if (f.comentario) sql += `COMMENT ON FUNCTION ${f.esquema}.${f.nombre}(${f.argumentos}) IS ${literal(f.comentario)};\n`;
    }

    sql += seccion(`2. Vistas del esquema reportes (${vistas.length}), en orden de dependencia`);
    for (const v of vistas) {
      sql += `\nCREATE OR REPLACE VIEW reportes.${v.nombre} AS\n${v.definicion.trim()}\n`;
      if (v.comentario) sql += `COMMENT ON VIEW reportes.${v.nombre} IS ${literal(v.comentario)};\n`;
    }

    sql += seccion(`3. Triggers que usan las funciones (${triggers.length})`);
    for (const t of triggers) {
      sql += `\n${t.definicion.replace(/^CREATE TRIGGER/, 'CREATE OR REPLACE TRIGGER')};\n`;
    }

    fs.writeFileSync(out, sql);
    console.log(`Vistas y funciones escritas en ${path.relative(process.cwd(), out)}: ` +
      `${funciones.length} funciones, ${vistas.length} vistas, ${triggers.length} triggers`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(`Error: ${e.message}`);
  process.exit(1);
});
