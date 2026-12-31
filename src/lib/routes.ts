/**
 * routes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Rutas de la app con nombre propio y las listas que usa el
 *            middleware para decidir quién puede entrar dónde.
 *
 * POR QUÉ EXISTE: El grupo app/(dashboard) NO aparece en la URL (los
 *            paréntesis son solo organización de Next.js), así que el
 *            middleware no puede preguntar "¿empieza con /dashboard?".
 *            Lista las rutas PÚBLICAS: una pantalla nueva nace protegida
 *            aunque nadie se acuerde de anotarla (26-dic-2026).
 *
 * USADO EN:   middleware.ts, components/auth/*, app/(dashboard)/*
 * ---------------------------------------------------------------
 */

// Inicio del ERP (docs/ERP_APP.md). /inicio de EVI personal queda fuera
// de la navegación hasta borrarse en la fase 8.
export const RUTA_INICIO = '/panel';
export const RUTA_INICIO_PERSONAL = '/inicio';
export const RUTA_LOGIN = '/login';
export const RUTA_REGISTRO = '/registro';
export const RUTA_RECUPERAR = '/recuperar';
// A donde llega quien confirmó su correo. Se ve con sesión o sin ella.
export const RUTA_CUENTA_CONFIRMADA = '/cuenta-confirmada';
const RUTA_ENLACE_CORREO = '/auth/confirm';
// El enlace que va en los correos: vuelve al mismo sitio desde donde se pidió.
export const enlaceDeCorreo = (destino: string) => `${window.location.origin}${RUTA_ENLACE_CORREO}?next=${destino}`;
// Fuera de las dos listas: se llega CON la sesión que abre el enlace del correo.
export const RUTA_NUEVA_CONTRASENA = '/nueva-contrasena';
export const RUTA_LANDING = '/';
export const RUTA_POR_COBRAR = '/por-cobrar';
export const RUTA_CUENTAS = '/cuentas';
export const RUTA_METAS = '/metas';

// Módulos del ERP.
export const RUTA_VENDER = '/vender';
export const RUTA_CAJA = '/caja';
export const RUTA_MIEMBROS = '/miembros';
// Solo el dueño general: los gerentes de todas las empresas (47_gerentes.sql).
export const RUTA_GERENTES = '/gerentes';
export const RUTA_GUIA = '/guia';
export const RUTA_PRACTICA = '/guia/practica';
export const RUTA_CUENTAS_DINERO = '/caja/cuentas';
export const RUTA_BANCOS = '/bancos';
export const RUTA_GASTOS = '/gastos';
export const RUTA_SUELDOS = '/sueldos';
export const RUTA_CONFIGURACION = '/configuracion';
export const RUTA_MI_JORNADA = '/mi-jornada';
// Abre el pago de un gasto fijo.
export const rutaPagarFijo = (id: string) => `${RUTA_GASTOS}?pagar=${id}`;
export const RUTA_PRODUCTOS = '/productos';
export const RUTA_PRODUCTO_NUEVO = '/productos/nuevo';
// Subida masiva desde Excel o CSV.
export const RUTA_IMPORTAR_PRODUCTOS = '/productos/importar';
export const RUTA_LISTAS_PRECIOS = '/productos/listas';
export const RUTA_CATEGORIAS = '/productos/categorias';
export const RUTA_ETIQUETAS = '/productos/etiquetas';
// Cómo se escriben los nombres y el código interno (55_formato_datos.sql).
export const RUTA_FORMATO_DATOS = '/productos/formato';
export const RUTA_COMBOS = '/productos/combos';
export const rutaEtiquetasDe = (productoId: string) => `${RUTA_ETIQUETAS}?producto=${productoId}`;
export const rutaProducto = (id: string) => `/productos/${id}`;
export const RUTA_INVENTARIO = '/inventario';
// Bodegas y tiendas: crearlas y decir desde cuáles se vende.
export const RUTA_UBICACIONES = '/inventario/ubicaciones';
export const RUTA_INVENTARIO_INICIAL = '/inventario/inicial';
export const RUTA_MOVIMIENTO = '/inventario/movimiento';
// Historial: ver todos los movimientos (y desde ahí hacer uno).
export const RUTA_MOVIMIENTOS = '/inventario/movimientos';
export const RUTA_LOTES_PENDIENTES = '/inventario/lotes-pendientes';
export const rutaMovimiento = (tipo: 'ajuste' | 'merma' | 'traslado', productoId?: string) =>
  (productoId ? `${RUTA_MOVIMIENTO}?tipo=${tipo}&producto=${productoId}` : `${RUTA_MOVIMIENTO}?tipo=${tipo}`);
// El Kardex son los «Movimientos recientes» de la ficha del producto.
export const rutaKardex = (productoId: string) => `${rutaProducto(productoId)}#movimientos`;
export const RUTA_COMPRAS = '/compras';
export const RUTA_PROVEEDORES = '/compras/proveedores';
export const RUTA_RECIBIR = '/compras/recibir';
// Pedido del cliente (17-dic-2026): Compras en cinco pantallas.
export const RUTA_QUE_COMPRAR = '/compras/que-comprar';
export const RUTA_EN_CAMINO = '/compras/en-camino';
export const RUTA_COMPRA_DIRECTA = '/compras/directa';
// Calendario de pedidos a proveedores (docs/ERP_PEDIDOS.md).
export const RUTA_PEDIDOS = '/compras/pedidos';
export const RUTA_PEDIDO_NUEVO = '/compras/pedidos/nuevo';
export const rutaPedidoNuevo = (proveedorId?: string, visitadorId?: string) =>
  (proveedorId ? `${RUTA_PEDIDO_NUEVO}?proveedor=${proveedorId}${visitadorId ? `&visitador=${visitadorId}` : ''}` : RUTA_PEDIDO_NUEVO);
export const rutaContinuarPedido = (armadoId: string) => `${RUTA_COMPRA_DIRECTA}?modo=pedido&armado=${armadoId}`;
// Desde la Recomendación de compras: el pedido o la compra llegan con esos productos y cantidades ya anotados.
const conProductos = (ruta: string, lista: { id: string; cantidad: number }[], proveedorId?: string | null) =>
  `${ruta}?productos=${lista.map((p) => `${p.id}:${p.cantidad}`).join(',')}${proveedorId ? `&proveedor=${proveedorId}` : ''}`;
export const rutaPedidoConProductos = (lista: { id: string; cantidad: number }[], proveedorId?: string | null) =>
  conProductos(RUTA_PEDIDO_NUEVO, lista, proveedorId);
export const rutaCompraConProductos = (lista: { id: string; cantidad: number }[], proveedorId?: string | null) =>
  conProductos(RUTA_COMPRA_DIRECTA, lista, proveedorId);
export const rutaRecibirPedido = (pedidoId: string) => `${RUTA_RECIBIR}?pedido=${pedidoId}`;
export const rutaPedidoDistinto = (pedidoId: string) => `${rutaRecibirPedido(pedidoId)}&distinto=1`;
export const RUTA_FACTURAS = '/compras/facturas';
export const RUTA_NUEVA_FACTURA = '/compras/facturas/nueva';
export const RUTA_POR_PAGAR = '/compras/por-pagar';
export const RUTA_PAGOS_HECHOS = '/compras/pagos';
export const rutaProveedor = (id: string) => `${RUTA_PROVEEDORES}/${id}`;
// La cuenta vive en la ficha del proveedor, en su pestaña «Saldo por pagar».
export const VER_POR_PAGAR = 'por-pagar';
export const rutaCuentaProveedor = (id: string) => `${rutaProveedor(id)}?ver=${VER_POR_PAGAR}`;
export const RUTA_CLIENTES = '/clientes';
export const RUTA_PENDIENTES = '/pendientes';
export const rutaCliente = (id: string) => `/clientes/${id}`;
export const rutaAbonarCliente = (id: string) => `${rutaCliente(id)}?abonar=1`;
export const RUTA_VENTAS = '/ventas';
export const RUTA_REPORTE_VENTAS = '/ventas?vista=reporte';
export const RUTA_REPORTES_ERP = '/reportes-erp';

// Quien ya tiene sesión no necesita ver estas: se le manda a /inicio.
export const RUTAS_DE_AUTH = [RUTA_LOGIN, RUTA_REGISTRO, RUTA_RECUPERAR];

// Lo único que se abre sin sesión. /auth/confirm recibe el enlace del correo; /demo
// usa datos inventados; /api responde por su cuenta y revisa la sesión en cada pedido.
const RUTAS_PUBLICAS = [...RUTAS_DE_AUTH, RUTA_NUEVA_CONTRASENA, RUTA_CUENTA_CONFIRMADA, RUTA_ENLACE_CORREO, '/demo', '/api'];
export const esPublica = (pathname: string) => pathname === RUTA_LANDING || coincideCon(pathname, RUTAS_PUBLICAS);

// Navegación COMPLETA (recarga la página) para los cambios de sesión:
// login, registro y cierre de sesión. Con router.replace() + refresh()
// Next.js 14 a veces dejaba la barra en /login mostrando /inicio. Una
// recarga garantiza URL correcta, que el middleware vea las cookies
// nuevas y que no quede en memoria nada del usuario anterior.
export function navegarConRecarga(ruta: string): void {
  window.location.replace(ruta);
}

// '/eventos/123' cuenta como '/eventos'; '/eventosx' no.
export function coincideCon(pathname: string, rutas: string[]): boolean {
  return rutas.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));
}
