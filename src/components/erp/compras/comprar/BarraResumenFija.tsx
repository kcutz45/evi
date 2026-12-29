/**
 * BarraResumenFija.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra inferior fija de «Armar» con el conteo de productos,
 *            el total y el botón «Seguir» (despeja la píldora móvil).
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 99): el total y la acción principal
 *            quedan siempre visibles sin desplazar hasta el fondo.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/comprar/{PasoArmarCompra,PasoPuntoCompra}.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, ArrowRight, ChevronUp } from 'lucide-react';
import { formatCurrency } from '@/lib/formatCurrency';

interface BarraResumenFijaProps {
  cantidad: number;
  total: number;
  textoSeguir?: string;
  onSeguir: () => void;
  onAtras?: () => void;
  // Abre el ticket (punto de compra).
  onVer?: () => void;
}

export function BarraResumenFija({ cantidad, total, textoSeguir = 'Continuar', onSeguir, onAtras, onVer }: BarraResumenFijaProps) {
  const texto = `${cantidad} producto${cantidad === 1 ? '' : 's'}`;
  const resumen = (
    <span className="block min-w-0">
      <span className="block truncate text-xs font-medium text-muted">{texto}</span>
      <span className="tabular block whitespace-nowrap text-base font-semibold text-dark sm:text-lg">{formatCurrency(total)}</span>
    </span>
  );
  return (
    <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 rounded-card bg-surface/95 px-4 py-3 shadow-float ring-1 ring-line backdrop-blur lg:hidden">
      <div className="flex min-w-0 items-center gap-2">
        {onAtras && (
          <button type="button" onClick={onAtras} aria-label="Atrás"
            className="grid size-11 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-10">
            <ArrowLeft size={18} aria-hidden />
          </button>
        )}
        {onVer
          ? <button type="button" onClick={onVer} aria-label={`Ver el ticket: ${texto}`} className="flex min-h-11 min-w-0 items-center gap-2 text-left">{resumen}<ChevronUp size={18} className="flex-none text-muted" aria-hidden /></button>
          : resumen}
      </div>
      <button type="button" onClick={onSeguir}
        className="inline-flex min-h-11 flex-none items-center gap-1.5 whitespace-nowrap rounded-tile bg-primary px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-11">
        {textoSeguir} <ArrowRight size={16} aria-hidden />
      </button>
    </div>
  );
}
