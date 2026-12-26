/**
 * RenglonConfirmar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un renglón resumido y tocable dentro del paso «Confirmar»:
 *            muestra el valor ya puesto («Se guarda en Tienda») y abre su
 *            editor inline al tocarlo.
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 99): lo que se puede deducir ya viene
 *            puesto y no estorba, pero siempre se puede cambiar en 1 toque.
 *
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   components/erp/compras/comprar/PasoConfirmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface RenglonConfirmarProps {
  etiqueta: string;
  valor: string;
  abierto: boolean;
  onAlternar: () => void;
  children: ReactNode;
}

export function RenglonConfirmar({ etiqueta, valor, abierto, onAlternar, children }: RenglonConfirmarProps) {
  return (
    <div className="overflow-hidden rounded-tile bg-light ring-1 ring-line">
      <button
        type="button"
        aria-expanded={abierto}
        onClick={onAlternar}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-track/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="min-w-0 text-sm text-muted">
          {etiqueta}{' '}
          <strong className="font-semibold text-dark">{valor}</strong>
        </span>
        <span className="inline-flex flex-none items-center gap-1 text-xs font-semibold text-primary">
          {abierto ? 'Listo' : 'Cambiar'}
          <ChevronDown size={15} className={cn('transition-transform', abierto && 'rotate-180')} aria-hidden />
        </span>
      </button>
      {abierto && <div className="border-t border-line bg-surface p-3.5">{children}</div>}
    </div>
  );
}
