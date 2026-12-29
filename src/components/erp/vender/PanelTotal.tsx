/**
 * PanelTotal.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel de cobro de /vender: barra compacta de Carrito +
 *            Cobrar en celular y tarjeta unificada de cobro a altura
 *            completa en PC (Cliente, mini-resumen, lo que suele llevar, Total
 *            y Vaciar / Cobrar F9).
 *
 * POR QUÉ EXISTE: Lo que se cobra, siempre a la vista. El mini-resumen se
 *            puede plegar para dejar el espacio al cliente (dueño, 28-dic-2026).
 *
 * DEPENDE DE: MiniResumenVenta, MontoGrande, Button, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronUp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { tieneMouse } from '@/lib/dispositivo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { MiniResumenVenta } from './MiniResumenVenta';

const REVISAR = 'Revise las líneas marcadas antes de cobrar.';

interface PanelTotalProps {
  total: number;
  resumen: ResumenPedido;
  puedeCobrar: boolean;
  // Por qué no se puede cobrar; null = lo dicen los renglones marcados.
  motivo: string | null;
  hayLineas: boolean;
  clienteSlot: ReactNode;
  // Lo que suele llevar el cliente.
  extraSlot: ReactNode;
  onCobrar: () => void;
  onAbrirResumen: () => void;
  onVaciar: () => void;
}

function BotonVaciar({ onVaciar }: { onVaciar: () => void }) {
  const [seguro, setSeguro] = useState(false);
  if (!seguro) {
    return (
      <button
        type="button"
        onClick={() => setSeguro(true)}
        className="h-12 shrink-0 rounded-tile px-3 text-sm font-medium text-muted transition-colors hover:bg-light hover:text-dark"
      >
        Vaciar
      </button>
    );
  }
  return (
    <span className="inline-flex h-12 items-center gap-1.5 rounded-tile bg-gold-soft px-2.5 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/25">
      ¿Vaciar?
      <button type="button" onClick={() => { onVaciar(); setSeguro(false); }} className="rounded bg-surface px-2 py-1 font-semibold text-dark">Sí</button>
      <button type="button" autoFocus={tieneMouse()} onClick={() => setSeguro(false)} className="px-1.5 py-1 text-muted hover:text-dark">No</button>
    </span>
  );
}

function BarraCarritoMovil({ total, resumen, puedeCobrar, motivo, hayLineas, onCobrar, onAbrirResumen }: Omit<PanelTotalProps, 'onVaciar' | 'clienteSlot' | 'extraSlot'>) {
  const n = resumen.items.length;
  return (
    <div className="flex flex-col gap-1.5 lg:hidden">
      {hayLineas && !puedeCobrar && (
        <p className="rounded-tile bg-gold-soft px-3 py-1.5 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          {motivo ?? REVISAR}
        </p>
      )}
      <div className="flex items-center justify-between gap-3 rounded-sheet bg-surface py-2.5 pl-4 pr-2.5 shadow-float [@media(max-height:480px)]:py-1.5">
        <button type="button" disabled={!hayLineas} onClick={onAbrirResumen}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-tile text-left outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={hayLineas ? 'Ver el resumen de la venta' : undefined}>
          <span className="min-w-0 flex-1">
            <span className="tabular block truncate text-2xl font-semibold leading-tight tracking-tight text-dark">{formatCurrency(total)}</span>
            <span className="flex items-center gap-1 text-xs text-muted">
              {hayLineas ? <>{n} {n === 1 ? 'producto' : 'productos'} <ChevronUp size={13} aria-hidden /></> : 'Sin productos'}
            </span>
          </span>
        </button>
        <Button size="lg" disabled={!puedeCobrar} onClick={onCobrar} className="shrink-0 whitespace-nowrap px-7 text-base font-semibold">
          Cobrar
        </Button>
      </div>
    </div>
  );
}

function PieCobro({ total, puedeCobrar, motivo, hayLineas, onCobrar, onVaciar }: Pick<PanelTotalProps, 'total' | 'puedeCobrar' | 'motivo' | 'hayLineas' | 'onCobrar' | 'onVaciar'>) {
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-dark">Total a cobrar</span>
        <MontoGrande monto={total} className="text-2xl text-dark xl:text-3xl" />
      </div>
      {hayLineas && !puedeCobrar && <p className="text-xs font-medium text-gold-ink">{motivo ?? REVISAR}</p>}
      <div className="flex items-center gap-2">
        {hayLineas && <BotonVaciar onVaciar={onVaciar} />}
        <Button size="lg" fullWidth className="text-base font-semibold" disabled={!puedeCobrar} onClick={onCobrar}>
          Cobrar <kbd className="hidden text-xs font-normal opacity-80 lg:inline">F9</kbd>
        </Button>
      </div>
    </div>
  );
}

export function PanelTotal({ total, resumen, puedeCobrar, motivo, hayLineas, clienteSlot, extraSlot, onCobrar, onAbrirResumen, onVaciar }: PanelTotalProps) {
  return (
    <aside aria-label="Total" className="lg:h-full lg:min-h-0">
      <BarraCarritoMovil total={total} resumen={resumen} puedeCobrar={puedeCobrar} motivo={motivo} hayLineas={hayLineas}
        onCobrar={onCobrar} onAbrirResumen={onAbrirResumen} />
      <div className="hidden h-full min-h-0 flex-col justify-between gap-2 overflow-hidden rounded-sheet bg-surface p-4 ring-1 ring-line lg:flex xl:p-5">
        <div className="border-b border-line pb-2">{clienteSlot}</div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
          <MiniResumenVenta resumen={resumen} total={total} onAmpliar={onAbrirResumen} />
          <div className="min-h-0 flex-initial overflow-y-auto empty:hidden">{extraSlot}</div>
        </div>
        <PieCobro total={total} puedeCobrar={puedeCobrar} motivo={motivo} hayLineas={hayLineas} onCobrar={onCobrar} onVaciar={onVaciar} />
      </div>
    </aside>
  );
}
