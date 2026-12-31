/**
 * accesoErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Dice si un rol puede entrar a una pantalla o acción del
 *            ERP, para no mostrarle en el menú lo que le va a decir
 *            «Tu rol no…» al entrar.
 *
 * POR QUÉ EXISTE: Pedido del dueño (sexta ronda, §13 de
 *            ERP_CAMBIOS_SESION.md): la barra, «Más», el Panel, el «+»
 *            y el buscador deben usar la MISMA regla que la pantalla.
 *            Solo oculta; la base valida igual. Los permisos extra de
 *            una persona no llegan al navegador: quien los tenga entra
 *            por la dirección y la base lo deja.
 *
 * DEPENDE DE: lib/constants.ts, lib/routes.ts, lib/proveedores.ts,
 *             lib/costos.ts, lib/existencias.ts, lib/cuentasDinero.ts, lib/movimientoInventario.ts
 * USADO EN:   hooks/useAccesoErp.ts, components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import {
  CARGAN_INVENTARIO,
  CONFIGURAN_UBICACIONES,
  EDITAN_CATALOGO,
  EDITAN_CLIENTES,
  EDITAN_CUENTAS,
  EDITAN_PRECIOS,
  PAGAN_PROVEEDORES,
  USAN_CAJA,
  VEN_REPORTES,
  VENDEN,
} from './constants';
import { veCostos, veEntregas, veProveedores } from './costos';
import { editaCuentas } from './cuentasDinero';
import { veExistencias } from './existencias';
import { tiposPermitidos } from './movimientoInventario';
import { editaProveedores, facturaCompras, pideCompras, recibeCompras } from './proveedores';
import {
  RUTA_BANCOS,
  RUTA_CAJA,
  RUTA_CATEGORIAS,
  RUTA_CLIENTES,
  RUTA_COMBOS,
  RUTA_COMPRA_DIRECTA,
  RUTA_COMPRAS,
  RUTA_CUENTAS_DINERO,
  RUTA_EN_CAMINO,
  RUTA_ETIQUETAS,
  RUTA_FACTURAS,
  RUTA_FORMATO_DATOS,
  RUTA_GASTOS,
  RUTA_GERENTES,
  RUTA_IMPORTAR_PRODUCTOS,
  RUTA_INVENTARIO,
  RUTA_INVENTARIO_INICIAL,
  RUTA_LISTAS_PRECIOS,
  RUTA_LOTES_PENDIENTES,
  RUTA_MIEMBROS,
  RUTA_MOVIMIENTO,
  RUTA_MOVIMIENTOS,
  RUTA_NUEVA_FACTURA,
  RUTA_PEDIDO_NUEVO,
  RUTA_PEDIDOS,
  RUTA_PAGOS_HECHOS,
  RUTA_POR_PAGAR,
  RUTA_PRODUCTO_NUEVO,
  RUTA_PROVEEDORES,
  RUTA_QUE_COMPRAR,
  RUTA_RECIBIR,
  RUTA_REPORTES_ERP,
  RUTA_SUELDOS,
  RUTA_CONFIGURACION,
  RUTA_UBICACIONES,
  RUTA_VENDER,
  RUTA_VENTAS,
} from './routes';

export const ROL_DUENO_GENERAL = 'dueno_general';

type Regla = (esDueno: boolean, roles: string[]) => boolean;

const conRol = (lista: string[]): Regla => (esDueno, roles) => esDueno || roles.some((r) => lista.includes(r));

const VEN_GASTOS = conRol([...VEN_REPORTES, 'permiso:gasto.registrar', 'permiso:caja.movimiento']);
const VEN_SUELDOS = conRol(['permiso:sueldo.pagar', 'permiso:sueldo.asistencia']);
const MANEJAN_EQUIPO = conRol(['permiso:equipo.manejar']);
export const configuraNegocio = conRol(['dueno', 'gerente']);

// Solo las rutas con regla; las demás (listas que todos pueden leer) se ven siempre.
const REGLAS: Record<string, Regla> = {
  [RUTA_VENDER]: conRol(VENDEN),
  [RUTA_CAJA]: conRol(USAN_CAJA),
  [RUTA_CUENTAS_DINERO]: editaCuentas,
  [RUTA_BANCOS]: editaCuentas,
  // El Cajero registra los de su turno; el contador los lee (68_gastos.sql).
  [RUTA_GASTOS]: VEN_GASTOS,
  // El Gerente solo marca días; los montos no le llegan de la base (69_sueldos.sql).
  [RUTA_SUELDOS]: VEN_SUELDOS,
  // Costos y montos de compra, según permiso (73_ver_costos.sql).
  [RUTA_COMPRAS]: veCostos,
  [RUTA_FACTURAS]: veCostos,
  [RUTA_PEDIDOS]: veCostos,
  [RUTA_EN_CAMINO]: veEntregas,
  [RUTA_PROVEEDORES]: veProveedores,
  [RUTA_RECIBIR]: recibeCompras,
  [RUTA_LOTES_PENDIENTES]: recibeCompras,
  [RUTA_NUEVA_FACTURA]: facturaCompras,
  [RUTA_PEDIDO_NUEVO]: pideCompras,
  [RUTA_QUE_COMPRAR]: pideCompras,
  // Recibe y registra el documento en un solo recorrido: pide los dos permisos.
  [RUTA_COMPRA_DIRECTA]: (esDueno, roles) => pideCompras(esDueno, roles) || (recibeCompras(esDueno, roles) && facturaCompras(esDueno, roles)),
  [RUTA_POR_PAGAR]: conRol(PAGAN_PROVEEDORES),
  // La base solo muestra todos los pagos a quien supervisa la caja (app.sees_cash, 37).
  [RUTA_PAGOS_HECHOS]: conRol([...VEN_REPORTES, 'permiso:caja.cuadrar']),
  [`${RUTA_PROVEEDORES}?nuevo=1`]: editaProveedores,
  [`${RUTA_CLIENTES}?nuevo=1`]: conRol(EDITAN_CLIENTES),
  // Existencias, según permiso (76_ver_inventario.sql).
  [RUTA_INVENTARIO]: veExistencias,
  [RUTA_MOVIMIENTOS]: veExistencias,
  [RUTA_INVENTARIO_INICIAL]: conRol(CARGAN_INVENTARIO),
  [RUTA_UBICACIONES]: conRol(CONFIGURAN_UBICACIONES),
  [RUTA_MOVIMIENTO]: (esDueno, roles) => tiposPermitidos(esDueno, roles).length > 0,
  [RUTA_PRODUCTO_NUEVO]: conRol(EDITAN_CATALOGO),
  [RUTA_IMPORTAR_PRODUCTOS]: conRol(EDITAN_CATALOGO),
  [RUTA_CATEGORIAS]: conRol(EDITAN_CATALOGO),
  [RUTA_ETIQUETAS]: conRol(EDITAN_CATALOGO),
  [RUTA_FORMATO_DATOS]: conRol(EDITAN_CUENTAS),
  [RUTA_COMBOS]: conRol(['permiso:promociones.editar']),
  [RUTA_LISTAS_PRECIOS]: conRol(EDITAN_PRECIOS),
  // El engranaje reúne lo administrativo: lo ve quien pueda entrar a algo de ahí.
  [RUTA_CONFIGURACION]: (esDueno, roles) => [configuraNegocio, VEN_GASTOS, VEN_SUELDOS, MANEJAN_EQUIPO].some((r) => r(esDueno, roles)),
  [RUTA_MIEMBROS]: MANEJAN_EQUIPO,
  // Cruza empresas: no basta ser Dueño de una (hooks/useAccesoErp.ts agrega este rol).
  [RUTA_GERENTES]: (_, roles) => roles.includes(ROL_DUENO_GENERAL),
  [RUTA_VENTAS]: conRol(VEN_REPORTES),
  [RUTA_REPORTES_ERP]: conRol(VEN_REPORTES),
};

// Mientras no se sabe el rol, lo que tiene regla no se muestra: mejor que aparezca
// un instante después que enseñar «Miembros» a un cajero y quitárselo.
export function tieneRegla(href: string): boolean {
  const [ruta = href] = href.split('?');
  return href in REGLAS || ruta in REGLAS;
}

export function puedeEntrar(href: string, esDueno: boolean, roles: string[]): boolean {
  const [ruta = href] = href.split('?');
  const regla = REGLAS[href] ?? REGLAS[ruta];
  return regla ? regla(esDueno, roles) : true;
}
