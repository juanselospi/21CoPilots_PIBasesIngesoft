import { Link, NavLink } from 'react-router'
import { Eye, Store } from 'lucide-react'
// Mismo aspecto que la barra del panel de administración
import '../admin-bar/AdminBar.css'
import Logo from '../logo/Logo.jsx'
import UserMenu from '../user-menu/UserMenu.jsx'
import { AUDITOR_PATH } from '../../routes.js'

// Lo único que el auditor puede consultar
const sections = [
    { to: `${AUDITOR_PATH}/bitacora`, label: 'Bitácora' },
    { to: `${AUDITOR_PATH}/reportes`, label: 'Reportes' },
]

// Barra de arriba del panel del auditor: como la del administrador, pero sin las alertas
// de inventario y con un aviso de que todo es de solo lectura
function AuditorBar({ user, onLogOut }) {
    return (
        <header className='admin-bar'>
            <Link to='/' className='admin-bar-logo'><Logo /></Link>
            <nav className='admin-bar-nav' aria-label='Panel de auditoría'>
                {sections.map(({ to, label }) => <NavLink key={to} to={to}>{label}</NavLink>)}
            </nav>
            <div className='admin-bar-actions'>
                <span className='chip chip-info'><Eye size={16} aria-hidden='true' />Solo lectura</span>
                <Link to='/' className='admin-bar-link'><Store size={20} />Ver tienda</Link>
                <span className='admin-bar-separator' aria-hidden='true' />
                <UserMenu user={user} onLogOut={onLogOut} logOutMessage='Vas a salir del panel de auditoría.' />
            </div>
        </header>
    )
}

export default AuditorBar
