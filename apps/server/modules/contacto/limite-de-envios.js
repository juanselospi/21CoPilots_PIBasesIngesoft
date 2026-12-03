/**
 * Cuenta cuántos mensajes se mandaron por clave dentro de una ventana de
 * tiempo, para que el formulario de contacto no sirva para llenar la bandeja
 * del negocio.
 *
 * Vive en memoria, como el límite de intentos de inicio de sesión: al
 * reiniciar el servidor se empieza de cero.
 */

const MINUTO = 60 * 1000;

export function crearLimiteDeEnvios({ maximo, ventanaMinutos, ahora = Date.now }) {
  // clave -> fechas en ms de los envíos que todavía cuentan
  const porClave = new Map();
  const ventana = ventanaMinutos * MINUTO;

  const vigentes = (clave, momento) => (porClave.get(clave) ?? []).filter((fecha) => momento - fecha < ventana);

  // Quita lo que ya no cuenta para que el mapa no crezca sin límite
  const limpiar = (momento) => {
    for (const clave of porClave.keys()) {
      if (vigentes(clave, momento).length === 0) porClave.delete(clave);
    }
  };

  return {
    /** Segundos que faltan para poder mandar otro, o 0 si todavía puede. */
    segundosDeEspera(clave) {
      const momento = ahora();
      const envios = vigentes(clave, momento);
      if (envios.length < maximo) return 0;
      return Math.ceil((envios[0] + ventana - momento) / 1000);
    },

    /** Anota un envío. */
    registrar(clave) {
      const momento = ahora();
      if (porClave.size > 1000) limpiar(momento);
      porClave.set(clave, [...vigentes(clave, momento), momento]);
    },
  };
}
