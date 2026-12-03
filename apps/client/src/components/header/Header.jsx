import { Link, useLocation, useNavigate } from 'react-router'
import { LayoutDashboard, Search, ShoppingCart, UserRound } from 'lucide-react'
import './Header.css'
import Logo from '../logo/Logo.jsx'
import UserMenu from '../user-menu/UserMenu.jsx'
import { catalogPath, panelPath } from '../../routes.js'

// `user` es el usuario de la sesion o null. Mientras que con `loadingSession` no se muestra ni el usuario ni el enlace de iniciar sesion para que no cambie de golpe.
// `onLogOut` es lo que se llama al confirmar "Cerrar sesión" en el menu de la cuenta
// `cartCount` son las unidades del carrito, el visitante y el administrador siempre ven 0
function Header({ categories, user, loadingSession, onLogOut, cartCount }) {
    const navigate = useNavigate()
    const location = useLocation()
    // En los resultados la caja muestra lo que se buscó; la key la reinicia al cambiar la búsqueda
    const currentSearch = location.pathname.startsWith(catalogPath())
        ? (new URLSearchParams(location.search).get('q') ?? '')
        : ''

    // Busca en todo el catálogo; los filtros y el orden se eligen en la página de resultados
    const search = (event) => {
        event.preventDefault()
        const term = new FormData(event.currentTarget).get('q')?.toString().trim() ?? ''
        navigate(term ? `${catalogPath()}?${new URLSearchParams({ q: term })}` : catalogPath())
    }

    return (
        <header className='header'>
            <div className='header-top'>
                <Link to='/' className='header-logo'><Logo /></Link>

                <form key={currentSearch} className='header-search' role='search' onSubmit={search}>
                    <input type='search' name='q' aria-label='Buscar en la tienda por nombre o código' placeholder='Buscar por nombre o código...' defaultValue={currentSearch} />
                    <button type='submit' aria-label='Buscar'><Search size={20} /></button>
                </form>

                {/* El administrador y el auditor vuelven a su panel desde la tienda */}
                {panelPath(user?.rol) && (
                    <Link to={panelPath(user.rol)} className='header-link'><LayoutDashboard size={20} />Panel</Link>
                )}
                {!loadingSession && (user ? (
                    <UserMenu user={user} onLogOut={onLogOut} logOutMessage='Vas a salir de tu cuenta.' />
                ) : (
                    <Link to='/acceso' className='header-link'><UserRound size={20} />Iniciar sesión</Link>
                ))}
                <Link to='/carrito' className='header-cart' aria-label={`Carrito, ${cartCount} ${cartCount === 1 ? 'producto' : 'productos'}`}>
                    <ShoppingCart size={20} />
                    Carrito
                    <span className='header-cart-count'>{cartCount}</span>
                </Link>
            </div>

            <nav className='header-categories'>
                {categories.map((category) => (
                    <Link key={category} to={catalogPath(category)}>{category}</Link>
                ))}
                <Link to={catalogPath()} className='header-categories-all'>Ver todo</Link>
            </nav>
        </header>
    )
}

export default Header
