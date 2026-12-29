/**
 * MarcoComprar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cabecera compacta compartida por Comprar («Ya lo tengo» y
 *            «Va en camino») y Recibir pedido («Llegó todo» / «Llegó
 *            distinto»): título corto, indicador 1 Armar → 2 Confirmar y
 *            Cancelar.
 *
 * POR QUÉ EXISTE: Ronda 19 (Puntos 99 y 100): reemplaza el riel lateral
 *            ancho por una barra de 2 pasos limpia para dejar todo el
 *            ancho al contenido en celular y PC.
 *
 * DEPENDE DE: components/erp/CancelarConAviso.tsx, lib/cn.ts
 * USADO EN:   app/(erp)/compras/recibir/page.tsx, compras/comprar/FlujoComprar.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { ReactNode } from 'react';
import { CancelarConAviso } from '@/components/erp/CancelarConAviso';
import { cn } from '@/lib/cn';

interface MarcoComprarProps {
  titulo: string;
  subtitulo?: string;
  /** Si se pasa `paso === null` (ej. «Llegó todo»), no se pinta el indicador de 2 pasos. */
  paso: 0 | 1 | null;
  cancelarHref: string;
  sucio: boolean;
  onCambiarModo?: () => void;
  textoCambiarModo?: string;
  children: ReactNode;
}

function IndicadorPasos({ paso }: { paso: 0 | 1 }) {
  return (
    <ol aria-label="Pasos" className="flex items-center gap-2 text-xs font-semibold">
      <li aria-current={paso === 0 ? 'step' : undefined} className={cn('whitespace-nowrap rounded-full px-3 py-1', paso === 0 ? 'bg-primary-soft text-primary ring-1 ring-primary/30' : 'bg-mint-soft text-mint-dark')}>
        1 · <span className="hidden sm:inline">Proveedor y productos</span><span className="sm:hidden">Compra</span>
      </li>
      <li aria-hidden className="h-px w-4 bg-line" />
      <li aria-current={paso === 1 ? 'step' : undefined} className={cn('whitespace-nowrap rounded-full px-3 py-1', paso === 1 ? 'bg-primary-soft text-primary ring-1 ring-primary/30' : 'bg-light text-muted')}>
        2 · <span className="hidden sm:inline">Revisión y datos finales</span><span className="sm:hidden">Revisión</span>
      </li>
    </ol>
  );
}

export function MarcoComprar({ titulo, subtitulo, paso, cancelarHref, sucio, onCambiarModo, textoCambiarModo, children }: MarcoComprarProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
          {subtitulo && <p className="text-sm font-medium text-muted">{subtitulo}</p>}
        </div>
        <div className="flex items-center gap-2">
          {onCambiarModo && textoCambiarModo && (
            <button type="button" onClick={onCambiarModo}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-tile bg-light px-3 text-xs font-semibold text-dark ring-1 ring-line hover:ring-dark lg:h-9 lg:min-h-0">
              {textoCambiarModo}
            </button>
          )}
          <CancelarConAviso href={cancelarHref} sucio={sucio} />
        </div>
      </header>
      {paso !== null && <IndicadorPasos paso={paso} />}
      {children}
    </div>
  );
}
