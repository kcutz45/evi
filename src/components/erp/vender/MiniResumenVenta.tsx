/**
 * MiniResumenVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tirilla compacta en el panel de cobro, para validar rápido todo lo
 *            anotado (cantidades, variantes, combos y montos) sin salir del
 *            buscador ni abrir otra pantalla.
 *
 * POR QUÉ EXISTE: El vendedor y el cliente a menudo confirman el pedido
 *            de un vistazo. Plegable para dejar la columna mínima si se
 *            desea, con botones rápidos de Copiar y Ampliar (F7). Se quitó una vez
 *            y el dueño lo pidió de vuelta (28-dic-2026).
 *
 * DEPENDE DE: lib/resumenVenta.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/PanelTotal.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Check, ChevronDown, Copy, Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoParaCopiar, type ResumenPedido } from '@/lib/resumenVenta';
import { RenglonesVenta } from './RenglonesVenta';

interface MiniResumenVentaProps {
  resumen: ResumenPedido;
  total: number;
  onAmpliar: () => void;
}

function ListaCompacta({ items }: { items: ResumenPedido['items'] }) {
  return (
    <ul className="flex min-h-0 flex-1 flex-col divide-y divide-line overflow-y-auto border-t border-line pr-1">
      {items.map((it) => (
        <li key={it.id} className="py-2 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 break-words font-medium text-dark">{it.titulo}</span>
            {!it.renglones && (
              <span className="tabular flex-none font-semibold text-dark">
                {it.monto !== null ? <CifraTabla monto={it.monto} ancho="min-w-[4.5rem]" /> : 'Sin precio'}
              </span>
            )}
          </div>
          {it.renglones && <div className="text-dark"><RenglonesVenta renglones={it.renglones} /></div>}
          {it.detalles.length > 0 && (
            <ul className="mt-0.5 flex flex-col gap-0.5 pl-3">
              {it.detalles.map((d, i) => (
                <li key={i} className="tabular text-xs text-muted">{d}</li>
              ))}
            </ul>
          )}
          {it.tomar && <p className="mt-0.5 break-words text-xs font-medium text-dark">{it.tomar}</p>}
        </li>
      ))}
    </ul>
  );
}

export function MiniResumenVenta({ resumen, total, onAmpliar }: MiniResumenVentaProps) {
  const [abierto, setAbierto] = useState(true);
  const [copiado, setCopiado] = useState(false);

  if (resumen.items.length === 0) return null;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoParaCopiar(resumen, total));
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1600);
    } catch { /* sin portapapeles en contextos restringidos */ }
  };

  return (
    <section aria-label="Resumen rápido del pedido" className={cn('hidden min-h-0 flex-col gap-1.5 overflow-hidden lg:flex', abierto ? 'flex-1' : 'flex-none')}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" tabIndex={-1} onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold text-dark hover:text-muted">
          <ChevronDown size={15} className={cn('transition-transform', !abierto && '-rotate-90')} aria-hidden />
          <span>Resumen</span>
          <span className="tabular whitespace-nowrap font-normal text-muted">{resumen.items.length} {resumen.items.length === 1 ? 'producto' : 'productos'} · {resumen.totalUnidades.toLocaleString('en-US')} u</span>
        </button>
        <div className="flex items-center gap-1">
          <button type="button" tabIndex={-1} onClick={() => void copiar()} title="Copiar resumen"
            className="inline-flex h-8 items-center gap-1 rounded-tile px-2 text-xs font-medium text-muted transition-colors hover:bg-track hover:text-dark">
            {copiado ? <Check size={12} className="text-mint-dark" aria-hidden /> : <Copy size={12} aria-hidden />}
            <span className={cn(!copiado && 'sr-only')}>{copiado ? 'Copiado' : 'Copiar'}</span>
          </button>
          <button type="button" tabIndex={-1} onClick={onAmpliar} title="Ampliar resumen para cliente (F7)"
            className="inline-flex h-8 items-center gap-1 rounded-tile px-2 text-xs font-medium text-muted transition-colors hover:bg-track hover:text-dark">
            <Maximize2 size={12} aria-hidden /><span className="sr-only">Ampliar</span>
            <kbd className="text-xs">F7</kbd>
          </button>
        </div>
      </div>
      {abierto && <ListaCompacta items={resumen.items} />}
    </section>
  );
}
