/**
 * Revisa los filtros de un reporte. El rango de fechas es obligatorio en
 * todos; los demás filtros solo se aceptan en los reportes que los usan.
 */

import { crearValidacion, texto } from "../../shared/validacion/validar-campos.js";
import { CANALES } from "../pedidos/administracion/validar-consulta-de-pedidos.js";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const AGRUPACIONES = Object.freeze(["dia", "semana", "mes"]);
const TOP_MAXIMO = 100;

/** Los filtros que un reporte puede declarar, además de las fechas. */
export const FILTROS = Object.freeze({
  familia: "familia",
  producto: "producto",
  cliente: "cliente",
  top: "top",
  agrupacion: "agrupacion",
  canal: "canal",
  usuario: "usuario",
});

// "2026-02-30" pasa el patrón pero no existe; así se descarta
function esFechaReal(valor) {
  if (!FECHA.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

/**
 * @param filtrosDelReporte los de FILTROS que acepta este reporte
 * @returns `{ desde, hasta }` como "AAAA-MM-DD", ambos inclusive, y los
 *   filtros del reporte con null si no vinieron
 * @throws {EntradaInvalida} con todos los campos que tienen problemas
 */
export function validarConsultaDeReporte(consulta = {}, filtrosDelReporte = []) {
  const validacion = crearValidacion();
  const leer = (campo) => (typeof consulta[campo] === "string" ? texto(consulta[campo]) : null);
  const acepta = (filtro) => filtrosDelReporte.includes(filtro);

  const leerFecha = (campo, nombre) => {
    const valor = leer(campo);
    if (valor === null) {
      validacion.anotar(campo, `Indique la fecha ${nombre} del período.`);
      return null;
    }
    if (!esFechaReal(valor)) {
      validacion.anotar(campo, `La fecha ${nombre} tiene que ser una fecha válida como 2026-11-03.`);
      return null;
    }
    return valor;
  };

  const desde = leerFecha("desde", "inicial");
  const hasta = leerFecha("hasta", "final");
  if (desde && hasta && desde > hasta) {
    validacion.anotar(["desde", "hasta"], "La fecha inicial no puede ser posterior a la final.");
  }

  // Un filtro que el reporte no usa se avisa, para que no parezca que se aplicó
  const desconocidos = Object.values(FILTROS).filter((filtro) => !acepta(filtro) && leer(filtro) !== null);
  if (desconocidos.length > 0) {
    validacion.anotar(desconocidos, `Este reporte no se filtra por: ${desconocidos.join(", ")}.`);
  }

  const filtros = {};
  if (acepta(FILTROS.familia)) filtros.familia = leer("familia");
  if (acepta(FILTROS.producto)) filtros.producto = leer("producto")?.toUpperCase() ?? null;

  if (acepta(FILTROS.cliente)) {
    const cliente = leer("cliente")?.toLowerCase() ?? null;
    if (cliente !== null && !CORREO.test(cliente)) validacion.anotar("cliente", "El cliente se indica con su correo.");
    filtros.cliente = cliente;
  }

  // HU-25: la cuenta del administrador o empleado que hizo los cambios
  if (acepta(FILTROS.usuario)) {
    const usuario = leer("usuario")?.toLowerCase() ?? null;
    if (usuario !== null && !CORREO.test(usuario)) validacion.anotar("usuario", "El usuario se indica con su correo.");
    filtros.usuario = usuario;
  }

  if (acepta(FILTROS.top)) {
    const texto = leer("top");
    const top = texto === null ? null : Number(texto);
    if (texto !== null && !(/^\d+$/.test(texto) && top >= 1 && top <= TOP_MAXIMO)) {
      validacion.anotar("top", `El Top tiene que ser un entero de 1 a ${TOP_MAXIMO}.`);
    }
    filtros.top = top;
  }

  if (acepta(FILTROS.agrupacion)) {
    const agrupacion = leer("agrupacion")?.toLowerCase() ?? "dia";
    if (!AGRUPACIONES.includes(agrupacion)) {
      validacion.anotar("agrupacion", `La agrupación tiene que ser ${AGRUPACIONES.join(", ")}.`);
    }
    filtros.agrupacion = agrupacion;
  }

  if (acepta(FILTROS.canal)) {
    const canal = leer("canal")?.toLowerCase() ?? null;
    if (canal !== null && !CANALES.includes(canal)) {
      validacion.anotar("canal", `El canal tiene que ser ${CANALES.join(", ")}.`);
    }
    filtros.canal = canal;
  }

  validacion.lanzarSiHayProblemas();
  return { desde, hasta, ...filtros };
}
