/**
 * sugeridosCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Une en una sola lista lo que está por agotarse y lo que se compra seguido a un proveedor.
 *
 * POR QUÉ EXISTE: La lista por marcar no debe repetir un producto ni ofrecer lo que ya está en el ticket.
 *
 * DEPENDE DE: lib/recomendacionCompras.ts, lib/regularesProveedor.ts
 * USADO EN:   components/erp/compras/comprar/SugeridosCompra.tsx
 * ---------------------------------------------------------------
 */
import type { ProductoRecomendado } from './recomendacionCompras';
import type { ProductoRegular } from './regularesProveedor';

export type Sugerido =
  | { id: string; urgente: true; item: ProductoRecomendado }
  | { id: string; urgente: false; item: ProductoRegular };

export function unirSugeridos(porAgotarse: ProductoRecomendado[], regulares: ProductoRegular[], puestos: ReadonlySet<string>): Sugerido[] {
  const urgentes = new Set(porAgotarse.map((x) => x.productoId));
  return [
    ...porAgotarse.map((item) => ({ id: item.productoId, urgente: true as const, item })),
    ...regulares.filter((r) => !urgentes.has(r.producto.id)).map((item) => ({ id: item.producto.id, urgente: false as const, item })),
  ].filter((s) => !puestos.has(s.id));
}

// Lo que está por agotarse viene marcado; tocar una fila invierte su marca.
export const estaMarcado = (s: Sugerido, tocados: ReadonlySet<string>) => s.urgente !== tocados.has(s.id);
