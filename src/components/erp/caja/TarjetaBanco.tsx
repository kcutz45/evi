/**
 * TarjetaBanco.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una cuenta de banco dibujada como tarjeta: banco, últimos
 *            números, saldo y registrar un movimiento.
 *
 * POR QUÉ EXISTE: Referencia 20 del dueño (28-dic-2026): tarjetas de color
 *            para reconocer cada cuenta de un vistazo.
 *
 * DEPENDE DE: hooks/useMontosOcultos.ts
 * USADO EN:   ./ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Archive, ArchiveRestore, ArrowLeftRight } from 'lucide-react';
import { useMonto } from '@/hooks/useMontosOcultos';
import { cn } from '@/lib/cn';
import type { CuentaConSaldo } from '@/types/facturas';

// Los de la paleta, en orden. El rojo no: se reserva para lo que pide atención.
const TONOS = [
  { caja: 'bg-primary-deep text-white', boton: 'bg-white/15 hover:bg-white/25' },
  { caja: 'bg-petroleo text-white', boton: 'bg-white/15 hover:bg-white/25' },
  { caja: 'bg-mint text-mint-ink', boton: 'bg-noche/10 hover:bg-noche/20' },
] as const;
const ARCHIVADA = { caja: 'bg-track text-muted', boton: 'bg-line hover:bg-surface' };
const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current';

interface TarjetaBancoProps { c: CuentaConSaldo; orden: number; onMover: () => void; onArchivar: () => void; className: string }

export function TarjetaBanco({ c, orden, onMover, onArchivar, className }: TarjetaBancoProps) {
  const monto = useMonto();
  const tono = c.archivada ? ARCHIVADA : TONOS[orden % TONOS.length] ?? TONOS[0];
  const Icono = c.archivada ? ArchiveRestore : Archive;
  return (
    <li className={cn('flex min-h-44 flex-col justify-between gap-4 rounded-sheet p-4 md:p-5', tono.caja, className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold leading-tight">{c.nombre}</p>
          <p className="truncate text-xs opacity-80">{c.banco ?? 'Banco'}{c.archivada && ' · Archivada'}</p>
        </div>
        <button type="button" onClick={onArchivar} aria-label={`${c.archivada ? 'Recuperar' : 'Archivar'} ${c.nombre}`} className={cn('-mr-2 -mt-2 grid size-11 flex-none place-items-center rounded-tile', FOCO)}><Icono size={17} aria-hidden /></button>
      </div>
      {c.ultimos4 && <p className="font-mono text-sm tracking-widest opacity-90"><span className="sr-only">Termina en </span><span aria-hidden>•••• </span>{c.ultimos4}</p>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs opacity-80">{c.saldo < 0 ? 'Saldo negativo: falta un movimiento' : 'Saldo'}</p>
          <p className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight">{monto(c.saldo)}</p>
        </div>
        {!c.archivada && <button type="button" onClick={onMover} className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors', tono.boton, FOCO)}><ArrowLeftRight size={16} aria-hidden /> Movimiento</button>}
      </div>
    </li>
  );
}
