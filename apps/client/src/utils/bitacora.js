// Reglas y textos de la pestaña «Bitácora» de «Cuentas y bitácora».

import { priceFormat } from '../components/product-card/productFormat.js'
import { movementTypes } from '../pages/merchandise/merchandiseFormat.js'
import { CANALES, ESTADOS } from './pedidosAdmin.js'

// Las categorías de admin.bitacora (migración 026), en el orden del filtro
export const CATEGORIAS = {
    sesion: 'Sesiones',
    pago: 'Pagos y facturas',
    pedido: 'Pedidos',
    inventario: 'Inventario',
    catalogo: 'Catálogo',
    cuenta: 'Cuentas',
    seguridad: 'Seguridad',
    otro: 'Otros',
}

// Los eventos que guarda el suscriptor de la bitácora del servidor, cada uno con la categoría
// que le pone la base (admin.categoria_de_evento); la factura la manda el servidor como pago.
// También son las opciones del filtro de eventos.
const EVENTOS_POR_CATEGORIA = {
    sesion: {
        inicio_sesion: 'Inicio de sesión',
        inicio_sesion_fallido: 'Intento de inicio fallido',
        inicio_sesion_bloqueado: 'Inicio de sesión bloqueado',
        cierre_sesion: 'Cierre de sesión',
    },
    pago: {
        pago_registrado: 'Cobro registrado',
        pago_confirmado: 'Pago confirmado',
        pago_rechazado: 'Pago rechazado',
        factura_emitida: 'Factura emitida',
    },
    pedido: {
        pedido_confirmado: 'Pedido confirmado',
        pedido_creado_manual: 'Pedido registrado a mano',
        estado_pedido_cambiado: 'Estado de pedido cambiado',
        pedido_modificado: 'Pedido modificado',
        pedido_cancelado: 'Pedido cancelado',
    },
    inventario: {
        movimiento_registrado: 'Movimiento de inventario',
        existencias_bajas: 'Existencias bajas',
    },
    catalogo: {
        parametro_modificado: 'Precio o margen modificado',
        producto_creado: 'Producto creado',
        producto_modificado: 'Producto modificado',
        estado_producto_cambiado: 'Estado de producto cambiado',
        producto_eliminado: 'Producto eliminado',
        productos_importados: 'Productos importados',
        familia_creada: 'Familia creada',
        familia_modificada: 'Familia modificada',
        familia_eliminada: 'Familia eliminada',
    },
    cuenta: {
        empleado_creado: 'Empleado creado',
        estado_empleado_cambiado: 'Empleado activado o desactivado',
        auditor_creado: 'Auditor creado',
        estado_auditor_cambiado: 'Auditor activado o desactivado',
    },
    seguridad: {
        acceso_denegado: 'Acceso denegado',
    },
}

export const EVENTOS = Object.assign({}, ...Object.values(EVENTOS_POR_CATEGORIA))

const CATEGORIA_DEL_EVENTO = Object.fromEntries(
    Object.entries(EVENTOS_POR_CATEGORIA).flatMap(([categoria, eventos]) => Object.keys(eventos).map((evento) => [evento, categoria])),
)

/** Los eventos de una categoría, o todos sin categoría, como `{ evento: nombre }`. */
export const eventosDeCategoria = (categoria) => (categoria ? EVENTOS_POR_CATEGORIA[categoria] ?? {} : EVENTOS)

/** Si el evento se ve con esa categoría elegida; sin categoría, todos se ven. */
export const eventoEnCategoria = (evento, categoria) => !categoria || CATEGORIA_DEL_EVENTO[evento] === categoria

const ENTIDADES = {
    pedido: 'Pedido',
    producto: 'Producto',
    familia: 'Familia',
    administrador: 'Empleado',
    auditor: 'Auditor',
    ruta: 'Ruta',
    sesion: 'Sesión',
    pago: 'Pago',
    factura: 'Factura',
    importacion: 'Importación',
}

export const nombreDeEntidad = (entidad) => ENTIDADES[entidad] ?? entidad

const METODOS_DE_PAGO = {
    tarjeta: 'Tarjeta',
    sinpe_movil: 'SINPE Móvil',
    efectivo: 'Efectivo',
    datafono: 'Datáfono',
    contra_entrega: 'Contra entrega',
    credito: 'Crédito',
}

// Por qué no se pudo entrar (MOTIVOS_DE_INICIO_FALLIDO del servidor). El motivo de un pago
// rechazado lo escribe quien lo rechaza y se muestra tal cual.
const MOTIVOS = {
    contrasena_incorrecta: 'Contraseña incorrecta',
    correo_sin_cuenta: 'El correo no tiene cuenta',
    cuenta_sin_acceso: 'La cuenta no tiene acceso (desactivada)',
    durante_el_bloqueo: 'Intentó mientras estaba bloqueado',
}

const ROLES = {
    administrador: 'Administrador',
    cliente: 'Cliente',
    auditor: 'Auditor',
    anonimo: 'Sin sesión',
}

// «Bloqueado por: 15 min»; menos de un minuto se cuenta en segundos
const duracion = (segundos) => (segundos < 60 ? `${segundos} s` : `${Math.ceil(segundos / 60)} min`)

const ETIQUETAS = {
    activo: 'Estado',
    tipo: 'Tipo',
    sku: 'Código',
    costoItem: 'Costo',
    costoUnitario: 'Costo unitario',
    precioUnitario: 'Precio unitario',
    porcentajeImportacion: 'Importación',
    margenGanancia: 'Margen',
    creditoOtorgado: 'Crédito a favor',
    creditoUsado: 'Crédito usado',
    unidadesRepuestas: 'Unidades repuestas',
    existenciasResultantes: 'Existencias',
    metodoPago: 'Medio de pago',
    nombreDestinatario: 'Destinatario',
    sinCuenta: 'Sin cuenta',
    categoria: 'Familia',
    rol: 'Rol',
    motivo: 'Motivo',
    segundos: 'Bloqueado por',
    pedido: 'Pedido',
    numFactura: 'Factura',
    numReferencia: 'Referencia del pago',
    conComprobante: 'Con comprobante',
    tasaImpuesto: 'Impuesto',
    admiteContrapedido: 'Contrapedido',
    activa: 'Estado',
    leidas: 'Filas leídas',
}

const dinero = (valor) => priceFormat.format(valor)
const porcentaje = (valor) => `${valor} %`
const FORMATOS = {
    costoItem: dinero,
    costoUnitario: dinero,
    precioUnitario: dinero,
    total: dinero,
    monto: dinero,
    creditoOtorgado: dinero,
    creditoUsado: dinero,
    porcentajeImportacion: porcentaje,
    margenGanancia: porcentaje,
    tasaImpuesto: porcentaje,
    estado: (valor) => ESTADOS[valor] ?? conMayuscula(valor),
    estadoDelProducto: (valor) => conMayuscula(valor),
    activo: (valor) => (valor ? 'Activo' : 'Inactivo'),
    activa: (valor) => (valor ? 'Activa' : 'Inactiva'),
    motivo: (valor) => MOTIVOS[valor] ?? String(valor),
    rol: (valor) => ROLES[valor] ?? conMayuscula(valor),
    segundos: duracion,
    canal: (valor) => CANALES[valor] ?? valor,
    tipo: (valor) => movementTypes[valor]?.label ?? conMayuscula(valor),
    metodoPago: (valor) => METODOS_DE_PAGO[valor] ?? conMayuscula(valor),
    pago: (valor) => conMayuscula(valor),
    unidadesRepuestas: (unidades) => unidades.map(({ sku, cantidad }) => `${cantidad} × ${sku}`).join(', ') || 'Ninguna',
}

// Lo que el evento trae pero la fila ya muestra en sus columnas
const CAMPOS_OMITIDOS = new Set(['fecha', 'correoAdministrador', 'correoUsuario'])

const conMayuscula = (texto) => {
    const frase = String(texto).replace(/_/g, ' ')
    return frase.charAt(0).toUpperCase() + frase.slice(1)
}

// «correoAdministrador» -> «Correo administrador»
const etiquetaDe = (campo) => ETIQUETAS[campo] ?? conMayuscula(campo.replace(/[A-Z]/g, (letra) => ` ${letra.toLowerCase()}`))

function textoDe(campo, valor) {
    if (FORMATOS[campo]) return FORMATOS[campo](valor)
    if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
    return typeof valor === 'object' ? JSON.stringify(valor) : String(valor)
}

// El valor anterior o nuevo de un registro como filas { etiqueta, texto }; sin nada que mostrar, una lista vacía
export function detalleDelValor(valor) {
    if (valor === null || typeof valor !== 'object') return []
    return Object.entries(valor)
        .filter(([campo, dato]) => dato !== null && dato !== undefined && !CAMPOS_OMITIDOS.has(campo))
        .map(([campo, dato]) => ({ etiqueta: etiquetaDe(campo), texto: textoDe(campo, dato) }))
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Lo que se escribió en el filtro de usuario, listo para la URL, o el problema que tiene. */
export function usuarioDelFiltro(texto) {
    const usuario = String(texto ?? '').trim().toLowerCase()
    if (usuario && !CORREO.test(usuario)) return { usuario: null, problema: 'Escriba el correo completo, como ana@correo.com.' }
    return { usuario, problema: null }
}

// Los filtros viven en la URL. Lo que no se reconoce se ignora, para que un enlace viejo no termine en un error.
export function leerConsultaDeBitacora(parametros) {
    const categoria = parametros.get('categoria') ?? ''
    const conCategoria = Object.hasOwn(CATEGORIAS, categoria) ? categoria : ''
    const evento = parametros.get('evento') ?? ''
    const { usuario } = usuarioDelFiltro(parametros.get('usuario'))
    const fecha = (nombre) => {
        const valor = parametros.get(nombre) ?? ''
        return FECHA.test(valor) && !Number.isNaN(new Date(valor).getTime()) ? valor : ''
    }
    const desde = fecha('desde')
    const hasta = fecha('hasta')
    const pagina = Number(parametros.get('pagina'))
    return {
        categoria: conCategoria,
        // Un evento de otra categoría no daría nada: se ignora
        evento: Object.hasOwn(EVENTOS, evento) && eventoEnCategoria(evento, conCategoria) ? evento : '',
        usuario: usuario ?? '',
        desde,
        // El servidor rechaza un rango al revés
        hasta: desde && hasta && desde > hasta ? '' : hasta,
        pagina: Number.isSafeInteger(pagina) && pagina > 0 ? pagina : 0,
    }
}

// El cambio de una fecha; si deja el rango al revés, quita la otra en vez de terminar en un error
export function cambioDeFecha({ desde, hasta }, campo, valor) {
    if (campo === 'desde') return { desde: valor, ...(valor && hasta && valor > hasta ? { hasta: '' } : {}) }
    return { hasta: valor, ...(valor && desde && desde > valor ? { desde: '' } : {}) }
}
