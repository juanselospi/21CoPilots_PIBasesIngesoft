/**
 * CAPA DE API: Controlador de reportes.
 */

import { aReporteDisponible, aRespuestaDeReporte } from "./reportes.dto.js";

export class ReportesController {
  #servicio;

  constructor({ servicio }) {
    this.#servicio = servicio;
  }

  // GET /
  listar = (_peticion, respuesta) => {
    respuesta.json({ datos: this.#servicio.listar().map(aReporteDisponible) });
  };

  // GET /:clave?desde&hasta&...  Sin datos responde 200 con la lista vacía y el mensaje
  generar = async (peticion, respuesta) => {
    const reporte = await this.#servicio.generar(peticion.params.clave, peticion.query);
    respuesta.json(aRespuestaDeReporte(reporte));
  };
}
