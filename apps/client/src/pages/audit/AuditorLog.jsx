// Mismo aspecto que la pestaña «Bitácora» de «Cuentas y bitácora»
import '../products/Products.css'
import '../settings/Settings.css'
import AuditLog from '../settings/AuditLog.jsx'

// Pantalla «Bitácora» del panel del auditor (HU-30): la misma consulta y los mismos filtros
// que ve el administrador en «Cuentas y bitácora», ahora como página propia.
function AuditorLog() {
    return (
        <main className='products'>
            <AuditLog asPage />
        </main>
    )
}

export default AuditorLog
