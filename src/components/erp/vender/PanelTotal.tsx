/**
 * PanelTotal.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Total de /vender: barra compacta de Carrito + Cobrar en
 *            celular y tarjeta completa en PC con «Cobrar» (F9) y el
 *            Mini-Resumen debajo.
 *
 * POR QUÉ EXISTE: En teléfono deja libre el centro de la pantalla sin
 *            duplicar una tarjeta enorme del total sobre el carrito.
 *
 * DEPENDE DE: MontoGrande, Button, MiniResumenVenta, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { tieneMouse } from '@/lib/dispositivo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { MiniResumenVenta } from './MiniResumenVenta';

interface PanelTotalProps {
  total: number;
  resumen: ResumenPedido;
  puedeCobrar: boolean;
  hayLineas: boolean;
  onCobrar: () => void;
  onAbrirResumen: () => void;
  onVaciar: () => void;
}

function Vaciar({ onVaciar }: { onVaciar: () => void }) {
  const [seguro, setSeguro] = useState(false);
  if (!seguro) return <button type="button" onClick={() => setSeguro(true)} className="text-xs font-medium text-muted transition-colors hover:text-dark">Vaciar ticket</button>;
  return (
    <span className="flex items-center gap-2 text-xs font-medium text-dark">
      ¿Vaciar todo?
      <button type="button" onClick={() => { onVaciar(); setSeguro(false); }} className="inline-flex min-h-11 items-center rounded-tile bg-gold-soft px-3 font-medium text-gold-ink ring-1 ring-gold-dark/25 lg:min-h-8 md:px-2.5">Sí</button>
      <button type="button" autoFocus={tieneMouse()} onClick={() => setSeguro(false)} className="inline-flex min-h-11 items-center rounded-tile px-3 font-normal text-muted hover:text-dark lg:min-h-8 md:px-2">No</button>
    </span>
  );
}

function BarraCarritoMovil({ total, resumen, puedeCobrar, hayLineas, onCobrar, onAbrirResumen }: Omit<PanelTotalProps, 'onVaciar'>) {
  const items = resumen.items.length;
  const detalle = hayLineas ? `Ver carrito · ${resumen.totalUnidades.toLocaleString('en-US')} u` : 'Carrito vacío';
  return (
    <div className="flex flex-col gap-1.5 lg:hidden">
      {hayLineas && !puedeCobrar && (
        <p className="rounded-tile bg-gold-soft px-3 py-1.5 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          Revisá las líneas marcadas antes de cobrar.
        </p>
      )}
      <div className="flex items-center justify-between gap-3 rounded-card bg-surface px-3.5 py-2.5 shadow-float ring-1 ring-line [@media(max-height:480px)]:py-1.5 [@media(max-height:480px)]:shadow-card">
        <button type="button" disabled={!hayLineas} onClick={onAbrirResumen}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-tile text-left outline-none disabled:opacity-60">
          <span className="relative grid size-10 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line">
            <ShoppingCart size={18} aria-hidden />
            {hayLineas && (
              <span className="tabular absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-fuerte px-1 text-xs font-semibold leading-5 text-fuerte-ink">
                {items}
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="tabular block truncate text-lg font-bold tracking-tight text-dark">{formatCurrency(total)}</span>
            <span className="block truncate text-xs text-muted">{detalle}</span>
          </span>
        </button>
        <Button variant="mint" size="md" icon={<Banknote size={18} strokeWidth={1.75} aria-hidden />} disabled={!puedeCobrar}
          onClick={onCobrar} className="shrink-0 whitespace-nowrap">
          Cobrar
        </Button>
      </div>
    </div>
  );
}

export function PanelTotal({ total, resumen, puedeCobrar, hayLineas, onCobrar, onAbrirResumen, onVaciar }: PanelTotalProps) {
  const lineas = resumen.items.length;
  return (
    <aside aria-label="Total">
      <BarraCarritoMovil total={total} resumen={resumen} puedeCobrar={puedeCobrar} hayLineas={hayLineas}
        onCobrar={onCobrar} onAbrirResumen={onAbrirResumen} />
      <div className="hidden flex-col gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-line lg:flex xl:p-5">
        <div className="flex items-end justify-between gap-3 lg:flex-col lg:items-start">
          <div>
            <p className="text-xs font-medium text-muted">Total a cobrar</p>
            <MontoGrande monto={total} className="mt-1 text-3xl text-dark sm:text-4xl xl:text-[42px]" />
          </div>
          <p className="tabular text-xs font-normal text-muted">
            {lineas} {lineas === 1 ? 'producto' : 'productos'}{resumen.totalUnidades > 0 ? ` · ${resumen.totalUnidades.toLocaleString('en-US')} u` : ''}
          </p>
        </div>
        <Button variant="mint" size="lg" fullWidth icon={<Banknote size={19} strokeWidth={1.75} aria-hidden />} disabled={!puedeCobrar} onClick={onCobrar}>
          Cobrar <kbd className="hidden rounded bg-black/10 px-1.5 py-0.5 text-xs font-medium lg:inline">F9</kbd>
        </Button>
        {hayLineas && !puedeCobrar && <p className="text-xs font-medium text-gold-ink">Revisá las líneas marcadas antes de cobrar.</p>}
        <MiniResumenVenta resumen={resumen} total={total} onAmpliar={onAbrirResumen} />
        {hayLineas && <div className="flex justify-center pt-0.5"><Vaciar onVaciar={onVaciar} /></div>}
      </div>
    </aside>
  );
}
