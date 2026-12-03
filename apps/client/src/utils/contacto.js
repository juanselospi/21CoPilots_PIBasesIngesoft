// Reglas del formulario de contacto, las mismas que revisa el servidor

export const LIMITES_DEL_CONTACTO = Object.freeze({
    nombre: 100,
    correo: 255,
    asunto: 150,
    mensaje: 5000,
})

const largoMaximo = (limite) => (valor) =>
    valor.length > limite ? `No puede pasar de ${limite} caracteres.` : null

export const definicionDelContacto = {
    nombre: { obligatorio: true, comprobar: largoMaximo(LIMITES_DEL_CONTACTO.nombre) },
    correo: { obligatorio: true, tipo: 'correo', comprobar: largoMaximo(LIMITES_DEL_CONTACTO.correo) },
    asunto: { obligatorio: true, comprobar: largoMaximo(LIMITES_DEL_CONTACTO.asunto) },
    mensaje: { obligatorio: true, comprobar: largoMaximo(LIMITES_DEL_CONTACTO.mensaje) },
}

export const contactoVacio = { nombre: '', correo: '', asunto: '', mensaje: '' }

// Con sesión iniciada el nombre y el correo ya se conocen
export function contactoInicial(usuario) {
    return { ...contactoVacio, nombre: usuario?.nombre ?? '', correo: usuario?.correo ?? '' }
}

// Lo que va al servidor, sin espacios en los extremos
export function mensajeDeContacto(valores) {
    return Object.fromEntries(Object.keys(contactoVacio).map((campo) => [campo, valores[campo].trim()]))
}
