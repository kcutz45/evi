/**
 * existencias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir quién ve las existencias y los movimientos de inventario.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): separar ver el inventario de
 *            cambiarlo. Solo oculta: la base valida con la misma lista
 *            (app.stock_permissions, 76_ver_inventario.sql).
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/accesoErp.ts, lib/permisosEquipo.ts, hooks/useVeExistencias.ts
 * ---------------------------------------------------------------
 */
export const PERMISOS_CON_EXISTENCIAS = [
  'inventario.ver', 'inventario.ajustar', 'inventario.trasladar', 'inventario.contar',
  'inventario.inicial', 'compra.pedir', 'compra.recibir', 'reportes.ver',
];
const VEN_EXISTENCIAS = PERMISOS_CON_EXISTENCIAS.map((c) => `permiso:${c}`);

export const veExistencias = (esDueno: boolean, roles: string[]): boolean => esDueno || roles.some((r) => VEN_EXISTENCIAS.includes(r));
