/**
 * CAPA DE DOMINIO: Reportes.
 *
 * Los reportes solo leen. Cada uno se declara en catalogo-de-reportes.js y
 * resuelve sus agrupaciones en la base, con las vistas del esquema
 * reportes; aquí se valida el período y se arma la respuesta, con un
 * mensaje claro cuando no hay datos.
 */

import { RecursoNoEncontrado } from "../../shared/errores/errores-de-dominio.js";
import { REPORTES } from "./catalogo-de-reportes.js";
import { validarConsultaDeReporte } from "./validar-consulta-de-reporte.js";

export class ReportesService {
  #repositorio;
  #porClave;

  constructor({ repositorio, reportes = REPORTES }) {
    this.#repositorio = repositorio;
    this.#porClave = new Map(reportes.map((reporte) => [reporte.clave, reporte]));
  }

  /** Para el menú del panel: qué reportes hay y qué filtros usa cada uno. */
  listar() {
    return [...this.#porClave.values()].map(({ clave, titulo, filtros }) => ({ clave, titulo, filtros }));
  }

  /**
   * @returns el reporte con sus filas, totales y los filtros aplicados; sin
   *   filas trae `mensaje` en vez de ser un error
   * @throws {RecursoNoEncontrado} si no existe un reporte con esa clave
   * @throws {EntradaInvalida} si el período o algún filtro no sirve
   */
  async generar(clave, consulta) {
    const reporte = this.#porClave.get(clave);
    if (!reporte) throw new RecursoNoEncontrado("el reporte", clave);

    const filtros = validarConsultaDeReporte(consulta, reporte.filtros);
    const { filas, totales = null } = await reporte.consultar(this.#repositorio, filtros);
    const mensaje = filas.length > 0 ? null : (reporte.mensajeSinDatos ?? mensajeSinDatos)(filtros);

    return { clave, titulo: reporte.titulo, filtros, filas, totales, mensaje };
  }
}

// "2026-11-01" -> "01/11/2026"
const comoFecha = (iso) => iso.split("-").reverse().join("/");

function mensajeSinDatos({ desde, hasta, ...otros }) {
  const conFiltros = Object.values(otros).some((valor) => valor !== null && valor !== undefined);
  const periodo = desde === hasta ? `el ${comoFecha(desde)}` : `entre el ${comoFecha(desde)} y el ${comoFecha(hasta)}`;
  return `No hay ventas ${periodo}${conFiltros ? " con los filtros elegidos" : ""}.`;
}
