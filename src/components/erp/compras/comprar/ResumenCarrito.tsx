/**
 * ResumenCarrito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Resumen de la compra: proveedor, productos y total con el botón de seguir.
 *
 * POR QUÉ EXISTE: Como en un carrito, el total queda a la vista en computadora; en celular lo lleva BarraResumenFija.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/comprar/PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/formatCurrency';

interface ResumenCarritoProps {
  proveedor: string | undefined;
  cantidad: number;
  total: number;
  onSeguir: () => void;
}

export function ResumenCarrito({ proveedor, cantidad, total, onSeguir }: ResumenCarritoProps) {
  return (
    <aside aria-label="Resumen de la compra" className="hidden flex-col gap-4 rounded-sheet bg-surface p-5 shadow-card ring-1 ring-line lg:sticky lg:top-4 lg:flex">
      <h2 className="text-base font-semibold tracking-tight text-dark">Resumen</h2>
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-muted">Proveedor</dt><dd className="min-w-0 break-words text-right font-medium">{proveedor ?? 'Sin elegir'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Productos</dt><dd className="tabular font-medium">{cantidad}</dd></div>
        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-line pt-4">
          <dt className="font-semibold">Total</dt><dd className="tabular text-2xl font-semibold tracking-tight">{formatCurrency(total)}</dd>
        </div>
      </dl>
      <button type="button" onClick={onSeguir}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-tile bg-primary px-5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
        Continuar <ArrowRight size={16} aria-hidden />
      </button>
    </aside>
  );
}
