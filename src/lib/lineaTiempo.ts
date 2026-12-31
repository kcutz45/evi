/**
 * lineaTiempo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas de la línea de tiempo de un producto: qué costó cada
 *            mes, cuánto se vende al mes y para cuánto alcanza lo que hay.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): quien compra necesita ver
 *            la historia del producto para decidir.
 *
 * DEPENDE DE: lib/dates.ts, services/erp/costosService.ts (tipo)
 * USADO EN:   components/erp/productos/ficha/LineaTiempo.tsx
 * ---------------------------------------------------------------
 */
import { hoyGT, moverMes } from './dates';
import type { MesProducto } from '@/services/erp/costosService';
import type { CompraProducto } from '@/types/historialProducto';

const LARGO_MES = 'yyyy-MM'.length;
const MESES_PROMEDIO = 3;
const CENTAVO = 0.01;

export interface MesLinea extends MesProducto {
  // Última compra del mes, por unidad; null si ese mes no se compró.
  costo: number | null;
  // Contra la compra del mes anterior con compras; 0 si no cambió.
  cambio: number;
}

// Los dos llegan de lo más nuevo a lo más viejo. Lo bonificado no es un precio.
export function armarLinea(meses: MesProducto[], compras: CompraProducto[]): MesLinea[] {
  const pagadas = compras.filter((c) => !c.bonificacion && c.costoUnidad > 0);
  const delMes = (mes: string) => pagadas.find((c) => c.fecha.startsWith(mes.slice(0, LARGO_MES)))?.costoUnidad ?? null;
  return meses.map((m) => {
    const costo = delMes(m.mes);
    const anterior = pagadas.find((c) => c.fecha < m.mes)?.costoUnidad ?? null;
    const dif = costo !== null && anterior !== null ? costo - anterior : 0;
    return { ...m, costo, cambio: Math.abs(dif) < CENTAVO ? 0 : dif };
  });
}

// Promedio de los últimos meses completos desde que el producto se mueve; el mes en curso no cuenta.
export function ventaPorMes(meses: MesProducto[], hoy = hoyGT()): number | null {
  const enCurso = `${hoy.slice(0, LARGO_MES)}-01`;
  const primero = meses[meses.length - 1]?.mes;
  if (!primero) return null;
  const completos = Array.from({ length: MESES_PROMEDIO }, (_, i) => moverMes(enCurso, -(i + 1))).filter((m) => m >= primero);
  if (completos.length === 0) return null;
  const vendido = completos.reduce((t, mes) => t + (meses.find((m) => m.mes === mes)?.vendido ?? 0), 0);
  return Math.max(0, vendido) / completos.length;
}

export function alcanzaPara(existencia: number, porMes: number): string {
  const semanas = (existencia / porMes) * (52 / 12);
  if (semanas < 1) return 'menos de una semana';
  if (semanas < 8) return `${Math.floor(semanas)} semana${Math.floor(semanas) === 1 ? '' : 's'}`;
  return `${Math.floor(existencia / porMes)} meses`;
}
