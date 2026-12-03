// Lo que cambia entre las cuentas de empleado y las de auditor en «Cuentas y bitácora».
// La tabla, el formulario y las acciones son los mismos (Accounts.jsx y AccountForm.jsx).

import { cambiarActivoAuditor, crearAuditor, listarAuditores } from '../../api/auditores.js'
import { cambiarActivoEmpleado, crearEmpleado, listarEmpleados } from '../../api/empleados.js'

// HU-02: entran al panel completo
export const EMPLOYEES = {
    title: 'Empleados',
    description: 'Entran al panel igual que el propietario, salvo crear cuentas y configurar el negocio.',
    addLabel: 'Agregar empleado',
    loading: 'Cargando empleados…',
    created: (nombre) => `Se creó la cuenta de ${nombre}. Ya puede entrar al panel con su correo y su contraseña.`,
    listar: listarEmpleados,
    crear: crearEmpleado,
    cambiarActivo: cambiarActivoEmpleado,
}

// HU-30: solo consultan la bitácora y los reportes
export const AUDITORS = {
    title: 'Auditores',
    description: 'Revisan la bitácora y los reportes, y pueden exportarlos, pero no pueden cambiar nada.',
    addLabel: 'Agregar auditor',
    loading: 'Cargando auditores…',
    empty: {
        title: 'Todavía no hay auditores',
        text: 'Cree una cuenta para que alguien revise lo que pasa en el sistema sin poder cambiar datos.',
    },
    created: (nombre) => `Se creó la cuenta de ${nombre}. Ya puede entrar al panel de auditoría con su correo y su contraseña.`,
    listar: listarAuditores,
    crear: crearAuditor,
    cambiarActivo: cambiarActivoAuditor,
}
