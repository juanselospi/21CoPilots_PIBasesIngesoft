// SCRUM-97: devuelve todos los errores del formulario en un solo recorrido.
export function validarCampos(valores, definicion) {
    const errores = {}
    for (const [campo, reglas] of Object.entries(definicion)) {
        // Una casilla sin marcar vale false, que como texto no esta vacio, por eso se revisa aparte
        if (reglas.tipo === 'casilla') {
            if (reglas.obligatorio && valores[campo] !== true) {
                errores[campo] = reglas.mensajeCasilla ?? 'Debe marcar esta casilla.'
            }
            continue
        }

        const valor = String(valores[campo] ?? '').trim()
        if (!valor) {
            // mensajeObligatorio dice qué falta, como «Elija la provincia.»
            if (reglas.obligatorio) errores[campo] = reglas.mensajeObligatorio ?? 'Este campo es obligatorio'
            continue
        }

        if (reglas.tipo === 'numero' || reglas.tipo === 'entero') {
            const numero = Number(valor)
            if (!Number.isFinite(numero) || (reglas.tipo === 'entero' && !Number.isInteger(numero))) {
                errores[campo] = 'Ingrese un número válido.'
            } else if (reglas.minimo !== undefined && (
                reglas.exclusivo ? numero <= reglas.minimo : numero < reglas.minimo
            )) {
                errores[campo] = reglas.mensajeMinimo ?? `El valor mínimo es ${reglas.minimo}.`
            } else if (reglas.maximo !== undefined && numero > reglas.maximo) {
                errores[campo] = reglas.mensajeMaximo ?? `El valor máximo es ${reglas.maximo}.`
            }
        } else if (reglas.tipo === 'correo' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
            errores[campo] = 'Ingrese un correo electrónico válido.'
        } else if (reglas.tipo === 'url') {
            try {
                const url = new URL(valor)
                if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
            } catch {
                errores[campo] = 'Ingrese una dirección web válida (http o https).'
            }
        }

        if (!errores[campo] && reglas.patron && !new RegExp(reglas.patron).test(valor)) {
            errores[campo] = reglas.mensajePatron ?? 'Revise el formato de este campo.'
        }

        // igualA: tiene que ser igual a otro campo, como al confirmar la contraseña
        if (!errores[campo] && reglas.igualA && valor !== String(valores[reglas.igualA] ?? '').trim()) {
            errores[campo] = reglas.mensajeIgualA ?? 'Los valores no coinciden.'
        }

        // comprobar: para lo que no se puede revisar con un patron, devuelve el mensaje o null si esta bien.
        // Recibe tambien los demas valores por si depende de otro campo
        if (!errores[campo] && reglas.comprobar) {
            const problema = reglas.comprobar(valor, valores)
            if (problema) errores[campo] = problema
        }
    }
    return errores
}
