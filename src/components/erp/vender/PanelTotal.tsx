/**
 * PanelTotal.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel de cobro de /vender: barra compacta de Carrito +
 *            Cobrar en celular y tarjeta unificada de cobro a altura
 *            completa en PC (Cliente, detalle del recibo, Total y
 *            Vaciar / Cobrar F9).
 *
 * POR QUÉ EXISTE: Reúne el resumen de la venta actual en una columna
 *            completa tipo recibo, manteniendo al celular liviano.
 *
 * DEPENDE DE: MontoGrande, Button, MiniResumenVenta, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ReceiptText, ShoppingCart, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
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
  clienteSlot?: ReactNode;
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
        className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-tile bg-light px-3.5 text-sm font-medium text-muted ring-1 ring-line transition-colors hover:bg-track hover:text-dark"
      >
        <Trash2 size={15} aria-hidden /> Vaciar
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

function BarraCarritoMovil({ total, resumen, puedeCobrar, hayLineas, onCobrar, onAbrirResumen }: Omit<PanelTotalProps, 'onVaciar' | 'clienteSlot'>) {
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

function DetalleVacio() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-tile bg-light/70 px-4 py-6 text-center">
      <ReceiptText size={22} className="text-muted-soft" strokeWidth={1.6} aria-hidden />
      <p className="max-w-[16rem] text-xs leading-relaxed text-muted">
        Aquí verás el detalle del cobro conforme agregués productos al ticket.
      </p>
    </div>
  );
}

function PieCobro({ total, resumen, puedeCobrar, hayLineas, onCobrar, onVaciar }: Pick<PanelTotalProps, 'total' | 'resumen' | 'puedeCobrar' | 'hayLineas' | 'onCobrar' | 'onVaciar'>) {
  const lineas = resumen.items.length;
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3.5">
      <div className="flex items-baseline justify-between gap-2 text-xs text-muted">
        <span>Artículos</span>
        <span className="tabular font-medium">
          {lineas} {lineas === 1 ? 'producto' : 'productos'}{resumen.totalUnidades > 0 ? ` · ${resumen.totalUnidades.toLocaleString('en-US')} u` : ''}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-dark">Total a cobrar</span>
        <MontoGrande monto={total} className="text-2xl text-dark xl:text-3xl" />
      </div>
      {hayLineas && !puedeCobrar && <p className="text-xs font-medium text-gold-ink">Revisá las líneas marcadas antes de cobrar.</p>}
      <div className="flex items-center gap-2">
        {hayLineas && <BotonVaciar onVaciar={onVaciar} />}
        <Button variant="mint" size="lg" fullWidth icon={<Banknote size={19} strokeWidth={1.75} aria-hidden />} disabled={!puedeCobrar} onClick={onCobrar}>
          Cobrar <kbd className="hidden rounded bg-black/10 px-1.5 py-0.5 text-xs font-medium lg:inline">F9</kbd>
        </Button>
      </div>
    </div>
  );
}

export function PanelTotal({ total, resumen, puedeCobrar, hayLineas, clienteSlot, onCobrar, onAbrirResumen, onVaciar }: PanelTotalProps) {
  return (
    <aside aria-label="Total" className="lg:h-full lg:min-h-0">
      <BarraCarritoMovil total={total} resumen={resumen} puedeCobrar={puedeCobrar} hayLineas={hayLineas}
        onCobrar={onCobrar} onAbrirResumen={onAbrirResumen} />
      <div className="hidden h-full min-h-0 flex-col justify-between gap-2 overflow-hidden rounded-card bg-surface p-4 shadow-card ring-1 ring-line lg:flex xl:p-5">
        {clienteSlot}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden py-1">
          {hayLineas ? <MiniResumenVenta resumen={resumen} total={total} onAmpliar={onAbrirResumen} /> : <DetalleVacio />}
        </div>
        <PieCobro total={total} resumen={resumen} puedeCobrar={puedeCobrar} hayLineas={hayLineas} onCobrar={onCobrar} onVaciar={onVaciar} />
      </div>
    </aside>
  );
}
