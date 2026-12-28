/**
 * TarjetaCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una cuenta de efectivo (el cajón o la caja chica) con su saldo
 *            y registrar un movimiento.
 *
 * POR QUÉ EXISTE: Las de banco se dibujan distinto (./TarjetaBanco.tsx).
 *
 * DEPENDE DE: hooks/useMontosOcultos.ts
 * USADO EN:   ./ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, Wallet } from 'lucide-react';
import { useMonto } from '@/hooks/useMontosOcultos';
import { cn } from '@/lib/cn';
import type { CuentaConSaldo } from '@/types/facturas';

export function TarjetaCuenta({ c, onMover, className }: { c: CuentaConSaldo; onMover: () => void; className: string }) {
  const monto = useMonto();
  const negativo = c.saldo < 0;
  return (
    <li className={cn('flex flex-col gap-4 rounded-sheet bg-surface p-4 ring-1 ring-line md:p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold leading-tight">{c.nombre}</p>
          <p className="text-xs text-muted">{c.nombre === 'Cajón' ? 'Efectivo de la caja registradora' : 'Efectivo aparte'}</p>
        </div>
        <Wallet size={20} strokeWidth={1.75} className="flex-none text-muted" aria-hidden />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={cn('text-xs', negativo ? 'font-medium text-gold-ink' : 'text-muted')}>{negativo ? 'Saldo negativo: falta un movimiento' : 'Saldo'}</p>
          <p className={cn('tabular whitespace-nowrap text-2xl font-semibold tracking-tight', negativo && 'text-gold-ink')}>{monto(c.saldo)}</p>
        </div>
        <button type="button" onClick={onMover} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-track px-4 text-sm font-semibold text-dark transition-colors hover:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <ArrowLeftRight size={16} aria-hidden /> Movimiento
        </button>
      </div>
    </li>
  );
}
