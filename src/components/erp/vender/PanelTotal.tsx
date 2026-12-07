/**
 * PanelTotal.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Columna derecha de /vender: Total a cobrar, botón «Cobrar»
 *            (F9) y el apartado de Mini-Resumen compacto debajo (en PC)
 *            o botón rápido «Resumen» (en celular/tablet).
 *
 * POR QUÉ EXISTE: Concentra cuánto se cobra y la vista compacta del
 *            pedido sin duplicar el selector prominente de cliente.
 *
 * DEPENDE DE: MontoGrande, Button, MiniResumenVenta, lib/resumenVenta.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { tieneMouse } from '@/lib/dispositivo';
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
      <button type="button" onClick={() => { onVaciar(); setSeguro(false); }} className="inline-flex min-h-11 items-center rounded-tile bg-gold-soft px-3 font-medium text-gold-ink ring-1 ring-gold-dark/25 md:min-h-8 md:px-2.5">Sí</button>
      <button type="button" autoFocus={tieneMouse()} onClick={() => setSeguro(false)} className="inline-flex min-h-11 items-center rounded-tile px-3 font-normal text-muted hover:text-dark md:min-h-8 md:px-2">No</button>
    </span>
  );
}

export function PanelTotal({ total, resumen, puedeCobrar, hayLineas, onCobrar, onAbrirResumen, onVaciar }: PanelTotalProps) {
  const lineas = resumen.items.length;
  return (
    <aside aria-label="Total" className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-line xl:p-5">
      <div className="flex items-end justify-between gap-3 lg:flex-col lg:items-start">
        <div>
          <p className="text-xs font-medium text-muted">Total a cobrar</p>
          <MontoGrande monto={total} className="mt-1 text-3xl text-dark sm:text-4xl xl:text-[42px]" />
        </div>
        <p className="tabular text-xs font-normal text-muted">
          {lineas} {lineas === 1 ? 'producto' : 'productos'}{resumen.totalUnidades > 0 ? ` · ${resumen.totalUnidades.toLocaleString('en-US')} u` : ''}
        </p>
      </div>
      <div className="flex gap-2">
        {hayLineas && (
          <Button variant="soft" size="lg" icon={<ClipboardList size={17} aria-hidden />} onClick={onAbrirResumen} className="lg:hidden">
            Resumen
          </Button>
        )}
        <Button variant="mint" size="lg" fullWidth icon={<Banknote size={19} strokeWidth={1.75} aria-hidden />} disabled={!puedeCobrar} onClick={onCobrar}>
          Cobrar <kbd className="hidden rounded bg-black/10 px-1.5 py-0.5 font-mono text-xs font-medium lg:inline">F9</kbd>
        </Button>
      </div>
      {hayLineas && !puedeCobrar && <p className="text-xs font-medium text-gold-ink">Revisá las líneas marcadas antes de cobrar.</p>}
      <MiniResumenVenta resumen={resumen} total={total} onAmpliar={onAbrirResumen} />
      {hayLineas && <div className="flex justify-center pt-0.5"><Vaciar onVaciar={onVaciar} /></div>}
    </aside>
  );
}
