/**
 * costos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir quién ve costos y quién ve compras, según sus permisos.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): quien compra ve los costos y la línea
 *            de tiempo del producto; quien solo cobra, no. Solo oculta: la base
 *            valida con las mismas listas (73_ver_costos.sql).
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/accesoErp.ts, hooks/useVeCostos.ts
 * ---------------------------------------------------------------
 */
const permisos = (codigos: string[]) => codigos.map((c) => `permiso:${c}`);

// app.cost_permissions(): cualquiera de estos muestra costos.
export const PERMISOS_CON_COSTO = [
  'costos.ver', 'compra.pedir', 'compra.recibir', 'compra.facturar', 'compra.anular',
  'pago.registrar', 'precios.editar', 'inventario.inicial', 'inventario.ajustar', 'reportes.ver',
];
const VEN_COSTOS = permisos(PERMISOS_CON_COSTO);
// Revisan lo que llega sin ver cuánto costó.
const REVISAN_SIN_COSTO = ['permiso:compra.revisar'];
const EDITAN_PROVEEDORES_SIN_COSTO = ['permiso:proveedores.editar'];

const tiene = (roles: string[], lista: string[]) => roles.some((r) => lista.includes(r));

export const veCostos = (esDueno: boolean, roles: string[]): boolean => esDueno || tiene(roles, VEN_COSTOS);
export const veEntregas = (esDueno: boolean, roles: string[]): boolean => veCostos(esDueno, roles) || tiene(roles, REVISAN_SIN_COSTO);
export const veProveedores = (esDueno: boolean, roles: string[]): boolean => veCostos(esDueno, roles) || tiene(roles, EDITAN_PROVEEDORES_SIN_COSTO);
