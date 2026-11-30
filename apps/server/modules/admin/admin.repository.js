/**
 * CAPA DE PERSISTENCIA: Repositorio de administración.
 *
 * Escribe en `usuarios.usuario`, `usuarios.sesion`, `admin.administrador` y `admin.auditor`.
 * El usuario se identifica por su correo, que la base guarda en minusculas y sin espacios.
 * El rol no es una columna, sale de si el correo esta en admin.administrador, admin.auditor o clientes.cliente.
 *
 * La contraseña llega ya transformada con hash; este repositorio jamás recibe ni devuelve una contraseña en limpio.
 */

import { enTransaccion } from "../../shared/db/unidad-de-trabajo.js";

// Una cuenta de administrador o de auditor desactivada ya no tiene ese rol.
// Si una cuenta tiene varios, gana el que más puede hacer
const ROL_DEL_USUARIO = `
       CASE WHEN a.correo_usuario IS NOT NULL AND a.activo THEN 'administrador'
            WHEN au.correo_usuario IS NOT NULL AND au.activo THEN 'auditor'
            WHEN c.correo_usuario IS NOT NULL THEN 'cliente'
       END AS rol,
       coalesce(a.es_propietario AND a.activo, false) AS "esPropietario"`;

const ESPECIALIZACIONES_DEL_USUARIO = `
  LEFT JOIN admin.administrador a  ON a.correo_usuario  = u.correo
  LEFT JOIN admin.auditor       au ON au.correo_usuario = u.correo
  LEFT JOIN clientes.cliente    c  ON c.correo_usuario  = u.correo`;

export class AdminRepository {
  #pool;

  constructor({ pool }) {
    this.#pool = pool;
  }

  /** El correo tiene que venir normalizado. Incluye el hash para el servicio. */
  // Se busca al usuario usando el correo normalizado
  async buscarUsuarioPorCorreo(correo) {
    const { rows } = await this.#pool.query(
      `SELECT u.correo, u.nombre, u.contrasena, ${ROL_DEL_USUARIO}
         FROM usuarios.usuario u
       ${ESPECIALIZACIONES_DEL_USUARIO}
        WHERE u.correo = $1`,
      [correo]
    );

    // Si no lo encuentra retorna null que es que no existe
    if (!rows[0]) return null;

    const { contrasena: contrasenaHash, ...usuario } = rows[0];
    return { ...usuario, contrasenaHash };
  }

  /** Se guarda el hash del token, nunca el token. */
  async crearSesion({ correoUsuario, tokenHash, venceEn }) {
    await this.#pool.query(
      `INSERT INTO usuarios.sesion (correo_usuario, token_hash, fecha_vencimiento)
       VALUES ($1, $2, $3)`,
      [correoUsuario, tokenHash, venceEn]
    );
  }

  /** Dueño de una sesión vigente y cuándo vence, o `null`. */
  async buscarUsuarioPorSesion(tokenHash) {
    const { rows } = await this.#pool.query(
      `SELECT u.correo, u.nombre, ${ROL_DEL_USUARIO}, s.fecha_vencimiento AS "venceEn"
         FROM usuarios.sesion s
         JOIN usuarios.usuario u ON u.correo = s.correo_usuario
       ${ESPECIALIZACIONES_DEL_USUARIO}
        WHERE s.token_hash = $1
          AND s.fecha_vencimiento > now()`,
      [tokenHash]
    );

    // Si no se enceuntra la usuario por token de sesion simplemente se asume que no existe.
    return rows[0] ?? null;
  }

  async extenderSesion(tokenHash, venceEn) {
    await this.#pool.query(
      `UPDATE usuarios.sesion SET fecha_vencimiento = $2 WHERE token_hash = $1`,
      [tokenHash, venceEn]
    );
  }

  /** @returns el correo del dueño de la sesión, o null si no existía */
  async borrarSesion(tokenHash) {
    const { rows } = await this.#pool.query(
      `DELETE FROM usuarios.sesion WHERE token_hash = $1 RETURNING correo_usuario`,
      [tokenHash]
    );
    return rows[0]?.correo_usuario ?? null;
  }

  // Las sesiones vencidas ya no sirven y solo ocupan espacio
  async borrarSesionesVencidas(correoUsuario) {
    await this.#pool.query(
      `DELETE FROM usuarios.sesion
        WHERE correo_usuario = $1
          AND fecha_vencimiento <= now()`,
      [correoUsuario]
    );
  }

  /**
   * Guarda el hash nuevo y cierra las demás sesiones del usuario en la misma
   * sentencia, así no queda la contraseña cambiada con sesiones viejas abiertas.
   */
  async cambiarContrasena({ correo, contrasenaHash, sesionQueSeQueda }) {
    await this.#pool.query(
      `WITH cambio AS (
         UPDATE usuarios.usuario SET contrasena = $2 WHERE correo = $1
       )
       DELETE FROM usuarios.sesion
        WHERE correo_usuario = $1
          AND token_hash <> $3`,
      [correo, contrasenaHash, sesionQueSeQueda]
    );
  }

  /**
   * Crea el usuario y su cuenta de administrador.
   * @returns false si el correo ya tiene un usuario
   */
  async crearEmpleado({ nombre, correo, contrasenaHash, creadoPor }) {
    return enTransaccion(this.#pool, async (cliente) => {
      const { rowCount } = await cliente.query(
        `INSERT INTO usuarios.usuario (correo, contrasena, nombre) VALUES ($1, $2, $3)
         ON CONFLICT (correo) DO NOTHING`,
        [correo, contrasenaHash, nombre]
      );
      if (rowCount === 0) return false;

      await cliente.query(
        `INSERT INTO admin.administrador (correo_usuario, creado_por) VALUES ($1, $2)`,
        [correo, creadoPor]
      );
      return true;
    });
  }

  /** El propietario primero y después los empleados por nombre. */
  async listarAdministradores() {
    const { rows } = await this.#pool.query(
      `SELECT u.correo, u.nombre, a.es_propietario, a.activo, a.creado_por
         FROM admin.administrador a
         JOIN usuarios.usuario u ON u.correo = a.correo_usuario
        ORDER BY a.es_propietario DESC, u.nombre`
    );
    return rows.map(aAdministrador);
  }

  async buscarAdministrador(correo) {
    const { rows } = await this.#pool.query(
      `SELECT u.correo, u.nombre, a.es_propietario, a.activo, a.creado_por
         FROM admin.administrador a
         JOIN usuarios.usuario u ON u.correo = a.correo_usuario
        WHERE a.correo_usuario = $1`,
      [correo]
    );
    return rows[0] ? aAdministrador(rows[0]) : null;
  }

  /** Al desactivar se cierran sus sesiones en la misma sentencia. */
  async cambiarActivo(correo, activo) {
    await this.#pool.query(
      `WITH cambio AS (
         UPDATE admin.administrador SET activo = $2 WHERE correo_usuario = $1
       )
       DELETE FROM usuarios.sesion WHERE correo_usuario = $1 AND NOT $2`,
      [correo, activo]
    );
  }

  /**
   * Crea el usuario y su cuenta de auditor.
   * @returns false si el correo ya tiene un usuario
   */
  async crearAuditor({ nombre, correo, contrasenaHash, creadoPor }) {
    return enTransaccion(this.#pool, async (cliente) => {
      const { rowCount } = await cliente.query(
        `INSERT INTO usuarios.usuario (correo, contrasena, nombre) VALUES ($1, $2, $3)
         ON CONFLICT (correo) DO NOTHING`,
        [correo, contrasenaHash, nombre]
      );
      if (rowCount === 0) return false;

      await cliente.query(`INSERT INTO admin.auditor (correo_usuario, creado_por) VALUES ($1, $2)`, [correo, creadoPor]);
      return true;
    });
  }

  async listarAuditores() {
    const { rows } = await this.#pool.query(
      `SELECT u.correo, u.nombre, au.activo, au.creado_por
         FROM admin.auditor au
         JOIN usuarios.usuario u ON u.correo = au.correo_usuario
        ORDER BY u.nombre`
    );
    return rows.map(aAuditor);
  }

  async buscarAuditor(correo) {
    const { rows } = await this.#pool.query(
      `SELECT u.correo, u.nombre, au.activo, au.creado_por
         FROM admin.auditor au
         JOIN usuarios.usuario u ON u.correo = au.correo_usuario
        WHERE au.correo_usuario = $1`,
      [correo]
    );
    return rows[0] ? aAuditor(rows[0]) : null;
  }

  /** Igual que con los empleados: al desactivar se cierran sus sesiones. */
  async cambiarActivoDeAuditor(correo, activo) {
    await this.#pool.query(
      `WITH cambio AS (
         UPDATE admin.auditor SET activo = $2 WHERE correo_usuario = $1
       )
       DELETE FROM usuarios.sesion WHERE correo_usuario = $1 AND NOT $2`,
      [correo, activo]
    );
  }

  /**
   * RF-54: guarda el hash de un enlace nuevo. Los que la persona había pedido
   * antes y no usó dejan de servir, así solo vale el último correo.
   */
  async crearRecuperacion({ correoUsuario, tokenHash, venceEn, esperaSegundos = 0 }) {
    return enTransaccion(this.#pool, async (cliente) => {
      // El candado es para que dos pedidos al mismo tiempo no pasen los dos la espera
      await cliente.query(`SELECT 1 FROM usuarios.usuario WHERE correo = $1 FOR NO KEY UPDATE`, [correoUsuario]);
      const { rows } = await cliente.query(
        `SELECT 1 FROM usuarios.recuperacion WHERE correo_usuario = $1 AND fecha_creacion > now() - make_interval(secs => $2)`,
        [correoUsuario, esperaSegundos]
      );
      if (rows.length > 0) return false;

      await cliente.query(`DELETE FROM usuarios.recuperacion WHERE correo_usuario = $1 AND fecha_uso IS NULL`, [
        correoUsuario,
      ]);
      await cliente.query(
        `INSERT INTO usuarios.recuperacion (token_hash, correo_usuario, fecha_vencimiento) VALUES ($1, $2, $3)`,
        [tokenHash, correoUsuario, venceEn]
      );
      return true;
    });
  }

  /** Solo consulta si el enlace todavía sirve; abrirlo no lo gasta. */
  async enlaceDeRecuperacionVigente(tokenHash) {
    const { rows } = await this.#pool.query(
      `SELECT 1 FROM usuarios.recuperacion
        WHERE token_hash = $1 AND fecha_uso IS NULL AND fecha_vencimiento > now()`,
      [tokenHash]
    );
    return rows.length > 0;
  }

  /**
   * Usa el enlace y cambia la contraseña en una transacción. Marcar el uso y
   * leer el dueño es una sola sentencia, así dos intentos a la vez no pueden
   * usar el mismo enlace. Cierra todas las sesiones de la cuenta.
   * @returns el correo del dueño, o null si el enlace no existe, ya se usó o venció
   */
  async restablecerContrasena({ tokenHash, contrasenaHash }) {
    return enTransaccion(this.#pool, async (cliente) => {
      const { rows } = await cliente.query(
        `UPDATE usuarios.recuperacion SET fecha_uso = now()
          WHERE token_hash = $1 AND fecha_uso IS NULL AND fecha_vencimiento > now()
          RETURNING correo_usuario`,
        [tokenHash]
      );
      const correo = rows[0]?.correo_usuario;
      if (!correo) return null;

      await cliente.query(`UPDATE usuarios.usuario SET contrasena = $2 WHERE correo = $1`, [correo, contrasenaHash]);
      await cliente.query(`DELETE FROM usuarios.sesion WHERE correo_usuario = $1`, [correo]);
      return correo;
    });
  }

  /** RF-52: una fila de la bitácora. La fecha la pone la base con clock_timestamp(). */
  // Sin categoría, la pone la base por el nombre del evento (026)
  async registrarEnBitacora({ correoUsuario, correoIntentado = null, ip = null, categoria = null, evento, entidad, entidadId, valorAnterior, valorNuevo }) {
    await this.#pool.query(
      `INSERT INTO admin.bitacora
              (correo_usuario, correo_intentado, ip, categoria, evento, entidad, entidad_id, valor_anterior, valor_nuevo)
       VALUES ($1, $2, $3::inet, $4, $5, $6, $7, $8::jsonb, $9::jsonb)`,
      [correoUsuario, correoIntentado, ip, categoria, evento, entidad, entidadId, aJson(valorAnterior), aJson(valorNuevo)]
    );
  }

  /** La bitácora filtrada con el nombre de cada usuario, de lo más nuevo a lo más viejo y con el total para paginar. */
  async listarBitacora({ entidad, entidadId, evento, correoUsuario, desde, hasta, limite, pagina, categoria = null }) {
    const { rows } = await this.#pool.query(
      `SELECT b.correo_usuario, b.correo_intentado, u.nombre AS nombre_usuario, b.fecha, b.evento,
              b.categoria, b.entidad, b.entidad_id, b.valor_anterior, b.valor_nuevo,
              count(*) OVER () AS total
         FROM admin.bitacora b
         LEFT JOIN usuarios.usuario u ON u.correo = b.correo_usuario
        WHERE ($1::text IS NULL OR b.entidad = $1)
          AND ($2::text IS NULL OR b.entidad_id = $2)
          AND ($3::text IS NULL OR b.evento = $3)
          AND ($4::text IS NULL OR $4 IN (b.correo_usuario, b.correo_intentado))
          AND ($5::timestamptz IS NULL OR b.fecha >= $5)
          AND ($6::timestamptz IS NULL OR b.fecha < $6)
          AND ($9::text IS NULL OR b.categoria = $9)
        ORDER BY b.fecha DESC, b.id DESC
        LIMIT $7 OFFSET $8`,
      [entidad, entidadId, evento, correoUsuario, desde, hasta, limite, pagina * limite, categoria]
    );

    return {
      registros: rows.map((fila) => ({
        correoUsuario: fila.correo_usuario,
        correoIntentado: fila.correo_intentado,
        nombreUsuario: fila.nombre_usuario,
        fecha: fila.fecha,
        evento: fila.evento,
        categoria: fila.categoria,
        entidad: fila.entidad,
        entidadId: fila.entidad_id,
        valorAnterior: fila.valor_anterior,
        valorNuevo: fila.valor_nuevo,
      })),
      total: Number(rows[0]?.total ?? 0),
    };
  }
}

const aAuditor = (fila) => ({
  correo: fila.correo,
  nombre: fila.nombre,
  activo: fila.activo,
  creadoPor: fila.creado_por,
});

const aAdministrador = (fila) => ({
  correo: fila.correo,
  nombre: fila.nombre,
  esPropietario: fila.es_propietario,
  activo: fila.activo,
  creadoPor: fila.creado_por,
});

const aJson = (valor) => (valor === null || valor === undefined ? null : JSON.stringify(valor));
