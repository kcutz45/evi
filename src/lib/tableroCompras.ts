/**
 * tableroCompras.ts
 *
 * PROPÓSITO:  Las cuentas del resumen de compras: cuánto se compró por mes, a quién y
 *             cuánto cambió contra el mes pasado.
 * POR QUÉ EXISTE: El dueño quiere ver aquí solo lo que resume las compras (26-dic-2026).
 * DEPENDE DE: lib/dates.ts, types/compras.ts
 * USADO EN:   components/erp/compras/inicio/TableroCompras.tsx
 */
import type { Recepcion } from '@/types/compras';
import { hoyGT, inicioDeMesGT, moverMes } from './dates';

export const MESES_TABLERO = 6;
const PROVEEDORES_VISIBLES = 5;
const CIEN = 100;

const mesDe = (r: Recepcion) => `${hoyGT(new Date(r.fecha)).slice(0, 7)}-01`;
const sumar = (lista: Recepcion[]) => lista.reduce((t, r) => t + r.valor, 0);

export function comprasPorMes(recepciones: Recepcion[], mes = inicioDeMesGT()): { fecha: string; total: number }[] {
  return Array.from({ length: MESES_TABLERO }, (_, i) => {
    const fecha = moverMes(mes, i - MESES_TABLERO + 1);
    return { fecha, total: sumar(recepciones.filter((r) => mesDe(r) === fecha)) };
  });
}

// En los meses de la gráfica; los que no caben se suman en «Otros».
export function comprasPorProveedor(recepciones: Recepcion[], mes = inicioDeMesGT()) {
  const desde = moverMes(mes, 1 - MESES_TABLERO);
  const mapa = new Map<string, { id: string; nombre: string; monto: number; entregas: number }>();
  for (const r of recepciones.filter((x) => mesDe(x) >= desde)) {
    const p = mapa.get(r.proveedorId) ?? { id: r.proveedorId, nombre: r.proveedor, monto: 0, entregas: 0 };
    mapa.set(r.proveedorId, { ...p, monto: p.monto + r.valor, entregas: p.entregas + 1 });
  }
  const orden = [...mapa.values()].sort((a, b) => b.monto - a.monto);
  const resto = orden.slice(PROVEEDORES_VISIBLES);
  if (resto.length === 0) return orden;
  const otros = { id: 'otros', nombre: 'Otros proveedores', monto: resto.reduce((t, p) => t + p.monto, 0), entregas: resto.reduce((t, p) => t + p.entregas, 0) };
  return [...orden.slice(0, PROVEEDORES_VISIBLES), otros];
}

// null: sin compras el mes pasado no hay con qué comparar.
export function cambioContraMesPasado(meses: { total: number }[]): number | null {
  const [antes, ahora] = meses.slice(-2);
  if (!antes || !ahora || antes.total <= 0) return null;
  return Math.round(((ahora.total - antes.total) / antes.total) * CIEN);
}
