/**
 * CobroEfectivo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campos para cobrar en efectivo dentro de HojaCobro: monto
 *            recibido, billetes rápidos (Exacto, Q20/Q50/Q100/Q200),
 *            vuelto en menta y aviso de doble confirmación en exacto.
 *
 * POR QUÉ EXISTE: Separa el bloque de efectivo al lado de CobroBanco y
 *            CobroMixto, manteniendo HojaCobro clara y debajo de 180 líneas.
 *
 * DEPENDE DE: CampoMonto, Button, MontoGrande, lib/ticketVenta.ts
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Button } from '@/components/ui/Button';
import { CampoMonto } from '@/components/ui/CampoMonto';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { cn } from '@/lib/cn';
import { billetesRapidos } from '@/lib/ticketVenta';

interface CobroEfectivoProps {
  total: number;
  texto: string;
  exactoListo: boolean;
  vuelto: number | null;
  onTexto: (t: string) => void;
  onExacto: () => void;
  onBillete: (v: string) => void;
}

export function CobroEfectivo({ total, texto, exactoListo, vuelto, onTexto, onExacto, onBillete }: CobroEfectivoProps) {
  const esExacto = texto.trim() === '';
  return (
    <>
      <CampoMonto etiqueta="¿Con cuánto paga?" valor={texto} onCambiar={onTexto} autoFocus />
      <div className="flex gap-1.5">
        <Button variant="soft" className={cn('min-w-0 flex-1 px-1', esExacto && exactoListo && 'bg-primary-soft text-primary ring-primary dark:text-dark')} aria-pressed={esExacto && exactoListo} onClick={onExacto}>Exacto</Button>
        {billetesRapidos(total).map((b) => (
          <Button key={b} variant="soft" className="tabular min-w-0 flex-1 px-1" onClick={() => onBillete(String(b))}>{`Q${b.toLocaleString('en-US')}`}</Button>
        ))}
      </div>
      {vuelto !== null && (!esExacto || exactoListo) && (
        <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3 text-mint-dark">
          <span className="text-sm font-medium">Vuelto</span>
          <MontoGrande monto={vuelto} className="text-3xl" />
        </div>
      )}
      {esExacto && exactoListo && (
        <p className="text-xs font-medium text-muted">Pago exacto. Confirme el cobro.</p>
      )}
    </>
  );
}
