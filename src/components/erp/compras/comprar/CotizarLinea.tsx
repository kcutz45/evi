/**
 * CotizarLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En cada producto del ticket: «Cotizar después» y lo que ya dieron otros proveedores.
 *
 * POR QUÉ EXISTE: La comparación debe verse justo al decidir la compra.
 *
 * DEPENDE DE: hooks/useCotizar.ts
 * USADO EN:   components/erp/compras/comprar/LineaTicketCompra.tsx
 * ---------------------------------------------------------------
 */

import { ListPlus } from 'lucide-react';
import type { Cotizar } from '@/hooks/useCotizar';
import { cn } from '@/lib/cn';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';

export function BotonCotizar({ cotizar, lineas, producto }: { cotizar: Cotizar; lineas: LineaRecepcion[]; producto: Producto }) {
  if (!cotizar.disponible) return null;
  return (
    <button type="button" onClick={() => { void cotizar.despues(lineas, producto); }} disabled={cotizar.enviando} aria-label={`Cotizar después: ${producto.nombre}`}
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-muted hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:min-h-8">
      <ListPlus size={15} aria-hidden /> Cotizar después
    </button>
  );
}

export function CotizadoPorOtros({ cotizar, linea, producto }: { cotizar: Cotizar; linea: LineaRecepcion; producto: Producto }) {
  const otros = cotizar.deOtros(linea, producto);
  const menor = otros[0];
  if (!menor) return null;
  const costo = leerMonto(linea.costo);
  return (
    <p className={cn('tabular text-xs font-semibold', costo !== null && menor.costo < costo ? 'text-gold-ink' : 'text-muted')}>
      Cotizado: {otros.map((c) => `${c.proveedor} ${formatCurrency(c.costo)}`).join(' · ')}
    </p>
  );
}
