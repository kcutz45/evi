/**
 * actividadCliente.ts
 *
 * PROPÓSITO:  Une las compras y los abonos de un cliente en una sola lista, de lo
 *             más reciente a lo más antiguo.
 * POR QUÉ EXISTE: «Actividad reciente» de la ficha cuenta qué ha pasado sin
 *             obligar a revisar dos pestañas.
 * DEPENDE DE: lib/fiado.ts
 * USADO EN:   components/erp/clientes/ficha/ActividadCliente.tsx
 */
import { hoyGT } from './dates';
import { FORMAS_PAGO } from './fiado';
import type { Abono } from '@/types/clientes';
import type { CompraHistorial } from '@/types/historialCompras';

export interface Actividad {
  id: string;
  tipo: 'compra' | 'abono';
  titulo: string;
  fecha: string;
  monto: number | null;
  // Qué llevó y cuánto falta por pagar: solo en una compra.
  compra?: CompraHistorial;
}

// El abono trae la hora en UTC: de noche ya es «mañana» y quedaba antes de lo que no debía.
const diaDe = (iso: string) => (iso.length > 10 ? hoyGT(new Date(iso)) : iso);

export function actividadReciente(compras: CompraHistorial[], abonos: Abono[], maximo: number): Actividad[] {
  const deCompras = compras.map((c): Actividad => ({ id: c.id, tipo: 'compra', titulo: `Compra ${c.numero ?? 'sin número'}`, fecha: c.fecha, monto: c.total, compra: c }));
  const deAbonos = abonos.map((a): Actividad => {
    const forma = FORMAS_PAGO.find((f) => f.valor === a.forma)?.texto;
    return { id: a.id, tipo: 'abono', titulo: forma ? `Abono · ${forma}` : 'Abono', fecha: diaDe(a.fecha), monto: a.monto };
  });
  return [...deCompras, ...deAbonos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, maximo);
}
