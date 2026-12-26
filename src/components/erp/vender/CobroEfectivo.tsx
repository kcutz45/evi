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
import { formatCurrency } from '@/lib/formatCurrency';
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
      <div className="flex flex-wrap gap-2">
        <Button variant={esExacto && exactoListo ? 'primary' : 'soft'} onClick={onExacto}>Exacto</Button>
        {billetesRapidos(total).map((b) => (
          <Button key={b} variant="soft" className="tabular" onClick={() => onBillete(String(b))}>{formatCurrency(b)}</Button>
        ))}
      </div>
      {vuelto !== null && (!esExacto || exactoListo) && (
        <div className="flex items-baseline justify-between gap-3 rounded-card bg-mint-soft px-4 py-3 text-mint-dark ring-1 ring-mint-dark/15">
          <span className="text-sm font-medium">Vuelto</span>
          <MontoGrande monto={vuelto} className="text-3xl" />
        </div>
      )}
      {esExacto && exactoListo && (
        <p className="text-xs font-medium text-muted">Pago exacto seleccionado. Presione Enter otra vez o presione el botón para confirmar.</p>
      )}
    </>
  );
}
