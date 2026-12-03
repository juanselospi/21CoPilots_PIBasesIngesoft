// Llamadas al servidor para consultar la bitácora de auditoría.

import { pedir } from './clienteHttp.js'

// De lo más nuevo a lo más viejo; responde { datos, meta } con el total para paginar.
// `usuario` es un correo: el servidor lo busca como usuario y como correo intentado sin cuenta.
export function listarBitacora({ categoria, evento, usuario, desde, hasta, limite, pagina } = {}, { signal } = {}) {
    return pedir('/api/admin/bitacora', {
        parametros: { categoria, evento, correo: usuario, desde, hasta, limite, pagina },
        signal,
        conMeta: true,
    })
}
