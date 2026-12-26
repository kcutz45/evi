/**
 * ResumenCarrito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Resumen de la compra: proveedor, productos, cómo se recibe y total con el botón de seguir.
 *
 * POR QUÉ EXISTE: Como en un carrito, el total queda a la vista en computadora; en celular lo lleva BarraResumenFija.
 *
 * DEPENDE DE: components/erp/Segmentado.tsx, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/comprar/PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/formatCurrency';
import { Segmentado } from '../../Segmentado';
import type { ModoComprar } from './ElegirTipoCompra';

const COMO_RECIBE: { valor: ModoComprar; texto: string }[] = [
  { valor: 'ahora', texto: 'Ya la tengo' },
  { valor: 'pedido', texto: 'Viene en camino' },
];

export interface EntregaCompra { valor: ModoComprar; onCambiar: () => void }

interface ResumenCarritoProps {
  proveedor: string | undefined;
  cantidad: number;
  total: number;
  /** undefined = su rol solo puede de una forma. */
  entrega?: EntregaCompra;
  onSeguir: () => void;
}

export function ResumenCarrito({ proveedor, cantidad, total, entrega, onSeguir }: ResumenCarritoProps) {
  return (
    <aside aria-label="Resumen de la compra" className={`flex-col gap-4 rounded-card bg-surface p-4 ring-1 ring-line md:p-5 lg:sticky lg:top-4 lg:flex ${entrega ? 'flex' : 'hidden'}`}>
      <h2 className="hidden text-lg font-semibold tracking-tight lg:block">Resumen</h2>
      <dl className="hidden flex-col gap-2 text-sm lg:flex">
        <div className="flex justify-between gap-3"><dt className="text-muted">Proveedor</dt><dd className="min-w-0 truncate text-right font-medium">{proveedor ?? 'Sin elegir'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Productos</dt><dd className="tabular font-medium">{cantidad}</dd></div>
      </dl>
      {entrega && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Mercadería</p>
          <Segmentado etiqueta="Cómo recibe la mercadería" opciones={COMO_RECIBE} valor={entrega.valor} onCambiar={(v) => { if (v !== entrega.valor) entrega.onCambiar(); }} />
        </div>
      )}
      <div className="hidden items-baseline justify-between gap-3 border-t border-line pt-4 lg:flex">
        <span className="font-semibold">Total</span>
        <span className="tabular text-2xl font-semibold tracking-tight">{formatCurrency(total)}</span>
      </div>
      <button type="button" onClick={onSeguir}
        className="hidden min-h-12 w-full items-center justify-center gap-2 rounded-tile bg-fuerte px-5 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:inline-flex">
        Seguir <ArrowRight size={16} aria-hidden />
      </button>
    </aside>
  );
}
