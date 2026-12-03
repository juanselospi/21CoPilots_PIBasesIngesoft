import { Link } from 'react-router'
import './Footer.css'
import { CONTACT_PATH, catalogPath } from '../../routes.js'

function Footer({ categories }) {
    return (
        <footer className='footer'>
            <div className='footer-column'>
                <h3>Categorías</h3>
                <ul className='footer-categories'>
                    {categories.map((category) => (
                        <li key={category}>
                            <Link to={catalogPath(category)}>{category}</Link>
                        </li>
                    ))}
                </ul>
            </div>

            <div className='footer-column'>
                <h3>Contacto</h3>
                <Link to={CONTACT_PATH}>Escríbanos</Link>
            </div>

            <div className='footer-column'>
                <h3>Términos</h3>
                <a href='#'>Términos y condiciones</a>
            </div>
        </footer>
    )
}

export default Footer
