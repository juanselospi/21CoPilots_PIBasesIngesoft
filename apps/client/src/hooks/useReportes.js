import { generarReporte, listarReportes } from '../api/reportes.js'
import { useRecursoRemoto } from './useRecursoRemoto.js'

// Los reportes que ofrece el servidor y los filtros de cada uno
export function useMenuDeReportes() {
    return useRecursoRemoto((signal) => listarReportes({ signal }), [])
}

// Sin reporte o sin consulta (falta el período) no se le pregunta al servidor y `datos` queda en null
export function useReporte(clave, consulta) {
    return useRecursoRemoto(
        (signal) => (clave && consulta ? generarReporte(clave, consulta, { signal }) : Promise.resolve(null)),
        [clave, JSON.stringify(consulta)],
    )
}
