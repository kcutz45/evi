/**
 * MiniResumenVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Apartado compacto tipo tirilla de recibo debajo de
 *            «Total a cobrar» y «Cobrar F9», para validar rápido todo
 *            lo anotado (cantidades, sabores, combos y montos) sin
 *            salir del buscador ni abrir otra pantalla.
 *
 * POR QUÉ EXISTE: El vendedor y el cliente a menudo confirman el pedido
 *            de un vistazo. Plegable para dejar la columna mínima si se
 *            desea, con botones rápidos de Copiar y Ampliar (F7).
 *
 * DEPENDE DE: lib/resumenVenta.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/PanelTotal.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, ChevronDown, Copy, Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoParaCopiar, type ResumenPedido } from '@/lib/resumenVenta';

interface MiniResumenVentaProps {
  resumen: ResumenPedido;
  total: number;
  onAmpliar: () => void;
}

function ListaCompacta({ items }: { items: ResumenPedido['items'] }) {
  return (
    <ul className="flex min-h-0 flex-1 flex-col divide-y divide-line overflow-y-auto rounded-tile bg-light px-3 py-1.5 ring-1 ring-line">
      {items.map((it) => (
        <li key={it.id} className="py-1.5 text-xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold text-dark">{it.titulo}</span>
            <span className="tabular flex-none font-semibold text-dark">
              {it.monto !== null ? formatCurrency(it.monto) : '—'}
            </span>
          </div>
          {it.detalles.length > 0 && (
            <ul className="mt-0.5 flex flex-col gap-0.5 pl-3">
              {it.detalles.map((d, i) => (
                <li key={i} className="tabular truncate text-xs text-muted">{d}</li>
              ))}
            </ul>
          )}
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
    <section aria-label="Resumen rápido del pedido" className="hidden min-h-0 flex-1 flex-col gap-2 overflow-hidden lg:flex">
      <div className="flex items-center justify-between gap-2">
        <button type="button" tabIndex={-1} onClick={() => setAbierto((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-dark hover:text-muted">
          <ChevronDown size={13} className={cn('transition-transform', !abierto && '-rotate-90')} aria-hidden />
          <span>Resumen ({resumen.items.length})</span>
          <span className="tabular font-normal text-muted">· {resumen.totalUnidades.toLocaleString('en-US')} u</span>
        </button>
        <div className="flex items-center gap-1">
          <button type="button" tabIndex={-1} onClick={() => void copiar()} title="Copiar resumen"
            className="inline-flex h-11 items-center gap-1 rounded-[8px] bg-light px-2 text-xs font-medium text-muted ring-1 ring-line transition-colors hover:text-dark lg:h-8">
            {copiado ? <Check size={12} className="text-mint-dark" aria-hidden /> : <Copy size={12} aria-hidden />}
            <span>{copiado ? 'Copiado' : 'Copiar'}</span>
          </button>
          <button type="button" tabIndex={-1} onClick={onAmpliar} title="Ampliar resumen para cliente (F7)"
            className="inline-flex h-11 items-center gap-1 rounded-[8px] bg-light px-2 text-xs font-medium text-muted ring-1 ring-line transition-colors hover:text-dark lg:h-8">
            <Maximize2 size={11} aria-hidden />
            <kbd className="text-xs">F7</kbd>
          </button>
        </div>
      </div>
      {abierto && <ListaCompacta items={resumen.items} />}
    </section>
  );
}
