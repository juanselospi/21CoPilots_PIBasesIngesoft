import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import '../../components/product-table/ProductTable.css'
import { esFormatoNumerico, formatearValor, valorDeCelda } from '../../utils/reportes.js'

const claseDe = ({ formato }) => (esFormatoNumerico(formato) ? 'product-table-number' : undefined)

// Tabla de un reporte: un encabezado por columna, los montos alineados a la derecha y, si el
// servidor los manda, los totales generales en el pie. Las filas van en el orden del servidor,
// que es el mismo que se exporta.
// Con `columnaFija` la primera columna se queda quieta mientras la tabla se desliza de lado.
// Con `abrir` ({ columna, enlace, accion }) cada valor de esa columna es un enlace que abre la
// fila, como una familia del reporte de margen que se abre por producto.
function ReportTable({ titulo, filas, columnas, totales, columnaFija = false, abrir = null }) {
    const [primera] = columnas
    const totalEnLaPrimera = totales && Object.hasOwn(totales, primera.clave)
    const tableClass = columnaFija ? 'product-table reports-table reports-table-fixed' : 'product-table reports-table'

    return (
        <div className='product-table-wrapper' tabIndex={0} aria-label={`Tabla: ${titulo}`}>
            <table className={tableClass}>
                <caption className='product-table-hidden'>{titulo}</caption>
                <thead>
                    <tr>
                        {columnas.map((columna) => <th key={columna.clave} scope='col' className={claseDe(columna)}>{columna.etiqueta}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {filas.map((fila, indice) => (
                        <tr key={indice}>
                            {columnas.map((columna) => {
                                const valor = valorDeCelda(fila, columna)
                                const texto = formatearValor(valor, columna.formato)
                                const seAbre = abrir?.columna === columna.clave && valor !== null && valor !== undefined && valor !== ''
                                return (
                                    <td key={columna.clave} className={claseDe(columna)}>
                                        {seAbre ? (
                                            <Link className='reports-open' to={{ search: abrir.enlace(valor) }} aria-label={abrir.accion(valor)} title={abrir.accion(valor)}>
                                                {texto}
                                                <ChevronRight size={14} aria-hidden='true' />
                                            </Link>
                                        ) : texto}
                                    </td>
                                )
                            })}
                        </tr>
                    ))}
                </tbody>
                {totales && (
                    <tfoot>
                        <tr>
                            {columnas.map((columna, indice) => {
                                if (indice === 0 && !totalEnLaPrimera) return <th key={columna.clave} scope='row'>Total general</th>
                                return (
                                    <td key={columna.clave} className={claseDe(columna)}>
                                        {Object.hasOwn(totales, columna.clave) ? formatearValor(totales[columna.clave], columna.formato) : ''}
                                    </td>
                                )
                            })}
                        </tr>
                    </tfoot>
                )}
            </table>
        </div>
    )
}

export default ReportTable
