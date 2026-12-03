/**
 * Raíz de composición (Composition Root).
 */

import { crearPool } from "./shared/db/pool.js";
import { BusDeEventos } from "./shared/eventos/bus-de-eventos.js";
import { crearEnviadorDeCorreo } from "./shared/correo/index.js";
import { crearExigirRol } from "./shared/http/autorizacion-por-rol.js";
import { crearIdentificarUsuario } from "./shared/http/autenticacion.js";

import { crearPasarelaDePago, PagosRepository } from "./modules/pagos/index.js";
import { crearFacturacionElectronica, FacturacionRepository } from "./modules/facturacion/index.js";

import { crearModuloAdmin } from "./modules/admin/index.js";
import { crearModuloContacto } from "./modules/contacto/index.js";
import { crearModuloCatalogo } from "./modules/catalogo/index.js";
import { crearModuloInventario } from "./modules/inventario/index.js";
import { crearModuloClientes } from "./modules/clientes/index.js";
import { crearModuloPedidos } from "./modules/pedidos/index.js";
import { crearModuloReportes } from "./modules/reportes/index.js";

import { registrarAlertaDeExistenciasBajas } from "./modules/inventario/suscriptores/alerta-de-existencias-bajas.js";
import { registrarSuscriptorDeBitacora } from "./shared/bitacora/suscriptor-de-bitacora.js";

// `pool` se pasa solo en pruebas, para correr todo dentro de una transacción
export function componerSistema(configuracion, { pool = crearPool(configuracion.baseDeDatos) } = {}) {
  const busDeEventos = new BusDeEventos();

  // Sistemas externos (por ahora solo son simulados)
  const pasarelaDePago = crearPasarelaDePago(
    configuracion.adaptadores.pasarelaDePago
  );

  const facturacionElectronica = crearFacturacionElectronica(
    configuracion.adaptadores.facturacionElectronica
  );

  const enviadorDeCorreo = crearEnviadorDeCorreo(configuracion.correo);

  const exigirRol = crearExigirRol(busDeEventos);

  // Los modulos van en orden de dependencia
  // Catalogo va antes que admin porque la importacion del excel guarda los productos a traves del catalogo
  // Inventario va primero porque catálogo le pide los cambios de stock
  const inventario = crearModuloInventario({
    pool,
    busDeEventos,
    exigirRol,
    umbralDeExistenciasBajas: configuracion.negocio.umbralDeExistenciasBajas,
  });

  const catalogo = crearModuloCatalogo({
    pool,
    busDeEventos,
    exigirRol,
    umbralDeExistenciasBajas: configuracion.negocio.umbralDeExistenciasBajas,
    fijarExistencias: (sku, existencias, opciones) => inventario.servicio.fijarExistencias(sku, existencias, opciones),
    registrarExistenciasIniciales: (cliente, ingreso) => inventario.servicio.registrarExistenciasIniciales(cliente, ingreso),
    publicarMovimientos: (movimientos, opciones) => inventario.servicio.publicarMovimientos(movimientos, opciones),
  });

  const admin = crearModuloAdmin({
    pool,
    busDeEventos,
    exigirRol,
    sesion: configuracion.sesion,
    recuperacion: configuracion.recuperacion,
    enviadorDeCorreo,
    importacion: configuracion.importacion,
    catalogo,
    negocio: configuracion.negocio,
  });

  // Las sesiones son del admin, por eso admin es quien dice de quien es cada cookie
  const identificarUsuario = crearIdentificarUsuario(
    (token) => admin.servicio.identificarPorToken(token),
    { cookieSegura: configuracion.sesion.cookieSegura }
  );

  const clientes = crearModuloClientes({
    pool,
    exigirRol,
    cuentas: admin.cuentas,
    cookieSegura: configuracion.sesion.cookieSegura,
  });

  const pedidos = crearModuloPedidos({
    pool,
    busDeEventos,
    exigirRol,
    inventario: inventario.servicio,
    clientes: clientes.servicio,
    motorDePrecios: catalogo.motorDePrecios,
    productosParaVenta: catalogo.productosParaVenta,
    pasarelaDePago,
    pagos: new PagosRepository({ pool }),
    facturas: new FacturacionRepository({ pool }),
    facturacionElectronica,
  });

  const reportes = crearModuloReportes({ pool, exigirRol });

  const contacto = crearModuloContacto({ enviadorDeCorreo, contacto: configuracion.contacto });

  // Observadores del bus de eventos para registros
  registrarSuscriptorDeBitacora(busDeEventos, {
    guardar: (registro) => admin.servicio.registrarEnBitacora(registro),
  });
  registrarAlertaDeExistenciasBajas(busDeEventos, {
    umbral: configuracion.negocio.umbralDeExistenciasBajas,
  });

  return {
    modulos: { admin, catalogo, inventario, clientes, pedidos, reportes, contacto },
    identificarUsuario,
    busDeEventos,
    verificarBaseDeDatos: () => pool.query("SELECT 1"),
    cerrar: () => pool.end(),
  };
}
