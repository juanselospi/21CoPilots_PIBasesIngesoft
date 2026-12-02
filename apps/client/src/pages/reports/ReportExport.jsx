import { useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { aCsv, aExcel, nombreDelArchivo } from '../../utils/exportarReporte.js'

const TIPO_EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function descargar(contenido, tipo, nombre) {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = nombre
    document.body.append(enlace)
    enlace.click()
    enlace.remove()
    // Después de que el navegador empezó la descarga
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Botones «Exportar CSV» y «Exportar Excel» del reporte abierto (RF-48). `crearTabla` arma lo que
// va en el archivo con las mismas columnas y totales de la pantalla. La librería de Excel pesa,
// así que se carga la primera vez que alguien exporta y no al abrir el panel.
function ReportExport({ clave, periodo, crearTabla, columnaFija = false }) {
    const [preparando, setPreparando] = useState(false)
    const [error, setError] = useState(null)

    const exportarCsv = () => {
        setError(null)
        descargar(aCsv(crearTabla()), 'text/csv;charset=utf-8', nombreDelArchivo(clave, periodo, 'csv'))
    }

    const exportarExcel = async () => {
        setError(null)
        setPreparando(true)
        try {
            const { default: ExcelJS } = await import('exceljs')
            const bytes = await aExcel(crearTabla(), ExcelJS, { columnaFija })
            descargar(bytes, TIPO_EXCEL, nombreDelArchivo(clave, periodo, 'xlsx'))
        } catch {
            setError('No se pudo preparar el archivo de Excel. Revise su conexión e inténtelo de nuevo.')
        } finally {
            setPreparando(false)
        }
    }

    return (
        <div className='reports-export'>
            <div className='reports-export-actions' role='group' aria-label='Exportar el reporte'>
                <button type='button' className='products-button' onClick={exportarCsv}>
                    <FileText size={16} aria-hidden='true' />
                    Exportar CSV
                </button>
                <button type='button' className='products-button' onClick={exportarExcel} disabled={preparando} aria-busy={preparando}>
                    <FileSpreadsheet size={16} aria-hidden='true' />
                    {preparando ? 'Preparando…' : 'Exportar Excel'}
                </button>
            </div>
            {error && <p className='reports-export-error' role='alert'>{error}</p>}
        </div>
    )
}

export default ReportExport
