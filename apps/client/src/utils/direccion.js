// Dirección de Costa Rica en cuatro partes: provincia, cantón, distrito y dirección exacta.
// La usan el registro, Mi cuenta, el checkout y Registrar venta. Al servidor va como
// `direccion: { provincia, canton, distrito, exacta }`, y él marca cada parte con problemas con
// ese mismo nombre, que es el del campo del formulario. Mismas reglas que clientes/direccion.js.

export const PROVINCIAS = ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón']

export const OPCIONES_DE_PROVINCIA = [
    { value: '', label: 'Elija una provincia' },
    ...PROVINCIAS.map((provincia) => ({ value: provincia, label: provincia })),
]

// Cada parte con su etiqueta y lo que necesita el control. El texto de ejemplo muestra el formato
export const PARTES_DE_LA_DIRECCION = [
    { campo: 'provincia', etiqueta: 'Provincia', autoComplete: 'address-level1' },
    { campo: 'canton', etiqueta: 'Cantón', autoComplete: 'address-level2', maxLength: 60, placeholder: 'Montes de Oca' },
    { campo: 'distrito', etiqueta: 'Distrito', autoComplete: 'address-level3', maxLength: 60, placeholder: 'San Pedro' },
    {
        campo: 'exacta',
        etiqueta: 'Dirección exacta',
        autoComplete: 'street-address',
        maxLength: 500,
        placeholder: 'Del parque 200 m norte, casa blanca de rejas negras',
        multilinea: true,
    },
]

export const CAMPOS_DE_LA_DIRECCION = PARTES_DE_LA_DIRECCION.map(({ campo }) => campo)

export const DIRECCION_VACIA = { provincia: '', canton: '', distrito: '', exacta: '' }

// Reglas para validarCampos: las cuatro son obligatorias
export const REGLAS_DE_LA_DIRECCION = {
    provincia: { obligatorio: true, mensajeObligatorio: 'Elija la provincia.' },
    canton: { obligatorio: true, mensajeObligatorio: 'Indique el cantón.' },
    distrito: { obligatorio: true, mensajeObligatorio: 'Indique el distrito.' },
    exacta: { obligatorio: true, mensajeObligatorio: 'Indique la dirección exacta.' },
}

// Los campos del formulario a partir de lo que guardó el servidor. Una dirección anterior a las
// cuatro partes llega solo con la exacta: las otras quedan vacías para que la persona las complete
export function valoresDeLaDireccion(direccion) {
    return {
        provincia: PROVINCIAS.includes(direccion?.provincia) ? direccion.provincia : '',
        canton: direccion?.canton ?? '',
        distrito: direccion?.distrito ?? '',
        exacta: direccion?.exacta ?? '',
    }
}

// Lo que se le manda al servidor, sin espacios en los extremos
export function direccionDelFormulario(valores) {
    return {
        provincia: valores.provincia,
        canton: valores.canton.trim(),
        distrito: valores.distrito.trim(),
        exacta: valores.exacta.trim(),
    }
}

export const mismaDireccion = (a, b) => CAMPOS_DE_LA_DIRECCION.every((campo) => (a?.[campo] ?? null) === (b?.[campo] ?? null))

// En una línea, de lo más cercano a lo más general: «Del parque 200 m norte, San Pedro, Montes de Oca, San José»
export function textoDeLaDireccion(direccion) {
    if (!direccion) return ''
    return [direccion.exacta, direccion.distrito, direccion.canton, direccion.provincia].filter(Boolean).join(', ')
}
