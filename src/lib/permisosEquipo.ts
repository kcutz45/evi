/**
 * permisosEquipo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los permisos ordenados por área, con qué permite cada uno, y cómo se suman
 *            los que se dan aparte del rol.
 *
 * POR QUÉ EXISTE: El dueño (28-dic-2026) no sabía qué abría cada permiso: salían en una sola
 *            lista. Además, las pantallas solo miraban el rol y el permiso extra no
 *            cambiaba nada; ahora viaja junto a los roles como «permiso:codigo».
 *
 * DEPENDE DE: types/miembros.ts
 * USADO EN:   services/erp/empresaService.ts, components/erp/miembros/*
 * ---------------------------------------------------------------
 */
import type { PermisoDisponible } from '@/types/miembros';

const PREFIJO = 'permiso:';

// Un permiso extra solo vale con algún rol (37_personal_pin.sql).
export const conPermisosExtra = (roles: string[], extras: string[]): string[] =>
  (roles.length > 0 ? [...roles, ...extras.map((p) => PREFIJO + p)] : roles);

interface Area { id: string; nombre: string; permisos: Record<string, { titulo: string; permite: string }> }

export const AREAS_PERMISOS: Area[] = [
  { id: 'ventas', nombre: 'Ventas', permisos: {
    'venta.confirmar': { titulo: 'Vender', permite: 'Usar el punto de venta y cobrar.' },
    'venta.anular': { titulo: 'Anular ventas', permite: 'Anular una venta del turno abierto.' },
    'venta.por_recaudar': { titulo: 'Entregar y cobrar después', permite: 'Dejar una venta por recaudar.' },
  } },
  { id: 'clientes', nombre: 'Clientes', permisos: {
    'clientes.editar': { titulo: 'Clientes y su tipo de precio', permite: 'Crear clientes, cambiar sus datos y pasarlos de minorista a mayorista.' },
    'cobro.registrar': { titulo: 'Recibir abonos', permite: 'Registrar lo que pagan los clientes con crédito.' },
  } },
  { id: 'caja', nombre: 'Caja', permisos: {
    'caja.abrir': { titulo: 'Abrir caja', permite: 'Iniciar un turno.' },
    'caja.cerrar': { titulo: 'Cerrar caja', permite: 'Registrar el efectivo contado sin ver el saldo esperado.' },
    'caja.movimiento': { titulo: 'Entradas y salidas de efectivo', permite: 'Registrar ingresos y egresos de efectivo.' },
    'gasto.registrar': { titulo: 'Registrar gastos', permite: 'Pagar gastos desde cualquier cuenta y manejar los gastos fijos.' },
    'caja.cuadrar': { titulo: 'Conciliar la caja de otra persona', permite: 'Revisar turnos ajenos y ver los totales de la caja.' },
  } },
  { id: 'compras', nombre: 'Compras y proveedores', permisos: {
    'compra.pedir': { titulo: 'Hacer pedidos', permite: 'Pedir a proveedores y cerrar pedidos.' },
    'compra.recibir': { titulo: 'Recibir mercadería', permite: 'Registrar la mercadería recibida.' },
    'compra.revisar': { titulo: 'Revisar entregas', permite: 'Comparar la entrega con el ticket y registrarla.' },
    'compra.facturar': { titulo: 'Registrar compras', permite: 'Registrar el comprobante y el total de la compra.' },
    'compra.anular': { titulo: 'Anular compras', permite: 'Anular una compra registrada.' },
    'pago.registrar': { titulo: 'Pagar a proveedores', permite: 'Ver saldos pendientes y registrar pagos.' },
    'proveedores.editar': { titulo: 'Editar proveedores', permite: 'Crear proveedores y cambiar sus datos.' },
  } },
  { id: 'productos', nombre: 'Productos y precios', permisos: {
    'catalogo.editar': { titulo: 'Editar productos', permite: 'Crear productos, presentaciones y códigos.' },
    'precios.editar': { titulo: 'Cambiar precios', permite: 'Cambiar precios de venta y tipos de precio.' },
    'promociones.editar': { titulo: 'Editar combos', permite: 'Crear y cambiar combos y promociones.' },
  } },
  { id: 'inventario', nombre: 'Inventario', permisos: {
    'inventario.trasladar': { titulo: 'Trasladar', permite: 'Mover mercadería entre bodegas y tienda.' },
    'inventario.contar': { titulo: 'Contar', permite: 'Hacer conteos físicos.' },
    'inventario.ajustar': { titulo: 'Ajustes y mermas', permite: 'Corregir existencias, registrar pérdidas y bloquear lotes.' },
    'inventario.inicial': { titulo: 'Inventario inicial', permite: 'Registrar la existencia inicial.' },
  } },
  { id: 'administracion', nombre: 'Administración', permisos: {
    'costos.ver': { titulo: 'Ver costos', permite: 'Ver cuánto cuesta cada producto, el valor del inventario y la línea de tiempo.' },
    'reportes.ver': { titulo: 'Ver reportes', permite: 'Ver ventas, ganancias y los totales de la caja.' },
    'sueldo.asistencia': { titulo: 'Marcar días trabajados', permite: 'Anotar quién vino a trabajar, sin ver sueldos.' },
    'sueldo.pagar': { titulo: 'Ver y pagar sueldos', permite: 'Ver cuánto gana cada empleado, pagarle y dar adelantos.' },
    'autorizacion.decidir': { titulo: 'Decidir autorizaciones', permite: 'Aprobar o rechazar solicitudes.' },
    'bitacora.ver': { titulo: 'Ver la bitácora', permite: 'Ver quién hizo cada cambio.' },
    'config.editar': { titulo: 'Bodegas, cajas y cuentas', permite: 'Configurar la ubicación de venta y las cuentas.' },
    'equipo.manejar': { titulo: 'Manejar el equipo', permite: 'Agregar personas y darles permisos.' },
  } },
];

export interface PermisoEnArea { codigo: string; titulo: string; permite: string }
export interface AreaConPermisos { id: string; nombre: string; permisos: PermisoEnArea[] }

// Solo los que quien mira puede dar. Uno que la base agregue después cae en «Otros».
export function permisosPorArea(disponibles: PermisoDisponible[]): AreaConPermisos[] {
  const hay = new Set(disponibles.map((p) => p.codigo));
  const conocidos = new Set(AREAS_PERMISOS.flatMap((a) => Object.keys(a.permisos)));
  const areas = AREAS_PERMISOS.map((a) => ({
    id: a.id, nombre: a.nombre, permisos: Object.entries(a.permisos).filter(([c]) => hay.has(c)).map(([codigo, p]) => ({ codigo, ...p })),
  }));
  const otros = disponibles.filter((p) => !conocidos.has(p.codigo)).map((p) => ({ codigo: p.codigo, titulo: p.descripcion, permite: '' }));
  return [...areas, { id: 'otros', nombre: 'Otros', permisos: otros }].filter((a) => a.permisos.length > 0);
}
