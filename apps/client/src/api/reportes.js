// Llamadas al servidor para los reportes del panel (solo administradores).

import { pedir } from './clienteHttp.js'

// El menú: [{ clave, titulo, filtros }], donde `filtros` son los que acepta cada reporte además de las fechas
export function listarReportes({ signal } = {}) {
    return pedir('/api/reportes', { signal })
}

/**
 * Un reporte con su período (desde y hasta, obligatorios) y sus filtros.
 * Responde { datos, meta }: las filas en `datos` y en `meta` el título, el período, los filtros
 * aplicados, los `totales`, la `moneda` y el `mensaje` cuando no hay datos.
 */
export function generarReporte(clave, consulta, { signal } = {}) {
    return pedir(`/api/reportes/${encodeURIComponent(clave)}`, { parametros: consulta, signal, conMeta: true })
}
