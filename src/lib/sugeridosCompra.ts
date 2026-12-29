/**
 * sugeridosCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Une en una sola lista lo que está por agotarse y lo que se compra seguido a un proveedor.
 *
 * POR QUÉ EXISTE: La lista por marcar no debe repetir un producto ni ofrecer lo que ya está en el ticket.
 *
 * DEPENDE DE: lib/recomendacionCompras.ts, lib/regularesProveedor.ts
 * USADO EN:   hooks/useSugeridosCompra.ts, components/erp/compras/comprar/FilaSugerida.tsx
 * ---------------------------------------------------------------
 */
import type { ProductoRecomendado } from './recomendacionCompras';
import type { ProductoRegular } from './regularesProveedor';
import type { Existencia } from '@/types/inventario';

export type Sugerido =
  | { id: string; urgente: true; item: ProductoRecomendado }
  // reponer: cuántas presentaciones faltan para volver al mínimo; 0 si la existencia alcanza.
  | { id: string; urgente: false; item: ProductoRegular; reponer: number };

export const porReponer = (s: Sugerido) => s.urgente || s.reponer > 0;

function faltaParaMinimo({ producto: p, presentacionId }: ProductoRegular, total: number): number {
  const factor = p.presentaciones.find((x) => x.id === presentacionId)?.factor ?? 1;
  if (total > 0 && total >= p.minimo) return 0;
  return Math.max(1, Math.ceil((p.minimo - Math.max(total, 0)) / factor));
}

/** Lo que está por agotarse, según las ventas, y lo que se le compra siempre a este proveedor. */
export function unirSugeridos(porAgotarse: ProductoRecomendado[], regulares: ProductoRegular[], existencia: Map<string, Existencia>): Sugerido[] {
  const urgentes = new Set(porAgotarse.map((x) => x.productoId));
  return [
    ...porAgotarse.map((item) => ({ id: item.productoId, urgente: true as const, item })),
    ...regulares.filter((r) => !urgentes.has(r.producto.id)).map((item) => ({
      id: item.producto.id, urgente: false as const, item, reponer: faltaParaMinimo(item, existencia.get(item.producto.id)?.total ?? 0),
    })),
  ];
}

function motivoHabitual(veces: number, total: number, minimo: number): string {
  if (total <= 0) return 'Agotado';
  if (minimo > 0 && total < minimo) return 'Por debajo del mínimo';
  return `Existencia suficiente. ${veces} ${veces === 1 ? 'compra' : 'compras'} en el último año`;
}

/** Por qué conviene comprarlo, en una frase. */
export function motivoSugerido(s: Sugerido, e: Existencia | undefined): string {
  if (!s.urgente) return motivoHabitual(s.item.veces, e?.total ?? 0, s.item.producto.minimo);
  const { urgencia, diasRestantes: dias } = s.item;
  if (urgencia === 'agotado') return 'Agotado';
  if (urgencia === 'pocos_dias' && dias !== null) return dias < 1 ? 'Se agota hoy al ritmo de venta actual' : `Se agota en ${dias} ${dias === 1 ? 'día' : 'días'} al ritmo de venta actual`;
  return 'Por debajo del mínimo';
}
