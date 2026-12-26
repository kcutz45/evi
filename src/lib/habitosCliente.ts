/**
 * habitosCliente.ts
 *
 * PROPÓSITO:  Cómo compra un cliente: ticket promedio, cuántas veces vino, cada
 *             cuántos días y qué día de la semana viene más.
 * POR QUÉ EXISTE: El dueño pidió conocer a su cliente, no solo su saldo (26-dic-2026).
 * DEPENDE DE: date-fns, lib/historialCompras.ts
 * USADO EN:   components/erp/clientes/ficha/HabitosCliente.tsx
 */
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { totalesCompras } from './historialCompras';
import type { CompraHistorial } from '@/types/historialCompras';

// Con menos visitas, «viene los martes» sería una casualidad.
const VISITAS_PARA_COSTUMBRE = 3;

export interface HabitosCliente {
  total: number;
  compras: number;
  promedio: number;
  ultima: string | null;
  // Días distintos en que compró.
  visitas: number;
  // Cada cuántos días viene; null con una sola visita.
  cadaDias: number | null;
  // 'martes'; null si todavía no hay costumbre.
  diaPreferido: string | null;
}

function diaMasFrecuente(fechas: string[]): string | null {
  if (fechas.length < VISITAS_PARA_COSTUMBRE) return null;
  const cuenta = new Map<string, number>();
  fechas.forEach((f) => {
    const dia = format(parseISO(f), 'EEEE', { locale: es });
    cuenta.set(dia, (cuenta.get(dia) ?? 0) + 1);
  });
  const [primero, segundo] = [...cuenta.entries()].sort((a, b) => b[1] - a[1]);
  if (!primero || primero[1] < 2 || primero[1] === segundo?.[1]) return null;
  return primero[0];
}

export function habitosDe(compras: CompraHistorial[]): HabitosCliente {
  const t = totalesCompras(compras);
  const fechas = [...new Set(compras.map((c) => c.fecha))].sort();
  const [primera, ultima] = [fechas[0], fechas[fechas.length - 1]];
  const cadaDias = primera && ultima && fechas.length > 1
    ? Math.max(1, Math.round(differenceInCalendarDays(parseISO(ultima), parseISO(primera)) / (fechas.length - 1))) : null;
  return { total: t.total, compras: t.compras, promedio: t.promedio, ultima: t.ultima, visitas: fechas.length, cadaDias, diaPreferido: diaMasFrecuente(fechas) };
}
