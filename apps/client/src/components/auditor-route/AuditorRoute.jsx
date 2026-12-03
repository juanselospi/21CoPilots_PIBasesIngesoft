import { Navigate, Outlet } from 'react-router'
import AuditorBar from '../auditor-bar/AuditorBar.jsx'
import { useSesion } from '../../hooks/useSesion.js'
import { panelPath } from '../../routes.js'

const AUDITOR_ROLE = 'auditor'

// Deja pasar a las rutas /auditoria/* solo al auditor (HU-30).
// El visitante va a Acceso, el administrador a su panel y el cliente a la tienda.
// Igual que en AdminRoute es solo la experiencia del usuario: la proteccion real es la del servidor,
// que al auditor solo le deja leer la bitacora y los reportes.
function AuditorRoute() {
    const { usuario, cargando, cerrarSesion } = useSesion()

    if (cargando) return <p>Verificando sesión…</p>
    if (!usuario) return <Navigate to='/acceso' replace />
    if (usuario.rol !== AUDITOR_ROLE) return <Navigate to={panelPath(usuario.rol) ?? '/'} replace />

    return (
        <>
            <AuditorBar user={usuario} onLogOut={cerrarSesion} />
            <Outlet />
        </>
    )
}

export default AuditorRoute
