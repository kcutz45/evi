/**
 * ConfirmacionAbono.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantallas visuales de «Procesando abono…» y
 *            «¡Abono registrado!» dentro de HojaAbono, estilo EVI.
 *
 * POR QUÉ EXISTE: Reemplaza el cierre brusco tras abonar con una
 *            secuencia clara (procesando → comprobante visual en
 *            menta con saldo restante), evitando dudas en teléfono.
 *
 * DEPENDE DE: components/ui (Button, MontoGrande), lib/fiado.ts,
 *             lib/formatCurrency.ts, types/clientes.ts
 * USADO EN:   components/erp/clientes/HojaAbono.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { CENTAVOS } from '@/lib/constants';
import { FORMAS_PAGO } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import type { FormaPago } from '@/types/clientes';

interface ProcesandoProps {
  nombre: string;
  monto: number;
}

export function EstadoProcesandoAbono({ nombre, monto }: ProcesandoProps) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-8 text-center">
      <div className="grid size-16 place-items-center rounded-full bg-mint-soft text-mint-dark ring-1 ring-mint-dark/20">
        <Loader2 size={28} strokeWidth={2} className="animate-spin" aria-hidden />
      </div>
      <div>
        <p className="text-base font-semibold text-dark">Procesando abono…</p>
        <p className="mt-1 text-sm text-muted">Registrando {formatCurrency(monto)} de {nombre}</p>
      </div>
    </div>
  );
}

interface ConfirmacionProps {
  nombre: string;
  monto: number;
  /** Lo que debía ANTES de este abono (no la cuenta ya recargada). */
  debe: number;
  forma: FormaPago;
  cuenta: string | null;
  referencia: string;
  onCerrar: () => void;
}

export function ConfirmacionAbono({ nombre, monto, debe, forma, cuenta, referencia, onCerrar }: ConfirmacionProps) {
  const nombreForma = FORMAS_PAGO.find((x) => x.valor === forma)?.texto ?? forma;
  // En centavos: Q100.10 − Q0.10 no debe dar Q99.99999.
  const restante = Math.max(0, Math.round((debe - monto) * CENTAVOS)) / CENTAVOS;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2 rounded-card bg-mint-soft px-4 py-5 text-center text-mint-dark ring-1 ring-mint-dark/20">
        <CheckCircle2 size={36} strokeWidth={2} className="animate-pop" aria-hidden />
        <p className="text-sm font-semibold">¡Abono registrado!</p>
        <MontoGrande monto={monto} className="text-4xl text-mint-dark" />
      </div>
      <dl className="divide-y divide-line rounded-tile bg-light px-3.5 py-1 text-sm ring-1 ring-line">
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-xs font-medium text-muted">Cliente</dt>
          <dd className="truncate text-right text-xs font-semibold text-dark">{nombre}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-xs font-medium text-muted">Forma de pago</dt>
          <dd className="text-right text-xs font-medium text-dark">{nombreForma}{cuenta ? ` · ${cuenta}` : ''}</dd>
        </div>
        {referencia.trim() && (
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-xs font-medium text-muted">Boleta / ref.</dt>
            <dd className="tabular text-right text-xs font-medium text-dark">{referencia.trim()}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-xs font-medium text-muted">Saldo restante</dt>
          <dd className="tabular text-sm font-semibold text-dark">{restante <= 0 ? 'Al día (Q0.00)' : formatCurrency(restante)}</dd>
        </div>
      </dl>
      <Button type="button" variant="primary" size="lg" fullWidth onClick={onCerrar} autoFocus>Listo</Button>
    </div>
  );
}
