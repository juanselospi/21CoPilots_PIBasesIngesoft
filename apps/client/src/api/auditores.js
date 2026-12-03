// Llamadas al servidor para las cuentas de auditor. Solo las puede usar el propietario.

import { pedir } from './clienteHttp.js'

// Las cuentas de auditor por nombre: [{ correo, nombre, activo, creadoPor }]
export function listarAuditores({ signal } = {}) {
    return pedir('/api/admin/auditores', { signal })
}

// Se piden los mismos datos que a un empleado; si el correo ya tiene una cuenta el servidor lo indica en `detalles.campos`
export function crearAuditor({ nombre, correo, contrasena }) {
    return pedir('/api/admin/auditores', { metodo: 'POST', cuerpo: { nombre, correo, contrasena } })
}

// Al desactivar una cuenta el servidor cierra sus sesiones
export function cambiarActivoAuditor(correo, activo) {
    return pedir(`/api/admin/auditores/${encodeURIComponent(correo)}/activo`, { metodo: 'PATCH', cuerpo: { activo } })
}
