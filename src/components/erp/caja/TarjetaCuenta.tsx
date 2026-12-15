/**
 * TarjetaCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una cuenta de dinero en la pantalla de cuentas: nombre,
 *            banco y últimos 4, saldo según EVI y los botones de
 *            «Movimiento» y archivar.
 *
 * POR QUÉ EXISTE: Desde la tarjeta se registra lo que pasó con esa cuenta;
 *            si está en negativo se pinta en dorado para no dejarla así.
 *
 * USADO EN:   components/erp/caja/ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
import { Archive, ArchiveRestore, ArrowLeftRight, Landmark, Wallet } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CuentaConSaldo } from '@/types/facturas';

function detalle(c: CuentaConSaldo): string {
  if (c.tipo !== 'banco') return c.nombre === 'Cajón' ? 'Efectivo de la caja registradora' : 'Efectivo aparte';
  return [c.banco ?? 'Banco', c.ultimos4 && `cuenta ··${c.ultimos4}`].filter(Boolean).join(' · ');
}

interface TarjetaProps {
  c: CuentaConSaldo;
  puedeEditar: boolean;
  onMover: () => void;
  onArchivar: () => void;
  className: string;
}

export function TarjetaCuenta({ c, puedeEditar, onMover, onArchivar, className }: TarjetaProps) {
  const Icon = c.tipo === 'banco' ? Landmark : Wallet;
  return (
    <li className={cn('flex flex-col gap-4 rounded-card p-5 ring-1 ring-line', c.archivada ? 'bg-light text-muted' : 'bg-surface', className)}>
      <div className="flex items-start gap-3">
        <span className={cn('grid size-12 flex-none place-items-center rounded-tile', c.tipo === 'banco' ? 'bg-fuerte text-fuerte-ink' : 'bg-mint text-mint-ink')}>
          <Icon size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold leading-tight">{c.nombre}</p>
          <p className="truncate text-xs font-normal text-muted">{detalle(c)}</p>
        </div>
        {puedeEditar && c.tipo === 'banco' && (
          <button type="button" onClick={onArchivar} aria-label={c.archivada ? `Recuperar ${c.nombre}` : `Archivar ${c.nombre}`}
            className="grid size-11 place-items-center rounded-tile text-muted hover:bg-light hover:text-dark lg:size-9">
            {c.archivada ? <ArchiveRestore size={16} aria-hidden /> : <Archive size={16} aria-hidden />}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted">Saldo según EVI</p>
          <p className={cn('tabular whitespace-nowrap text-2xl font-semibold tracking-tight', c.saldo < 0 && 'text-gold-dark')}>{formatCurrency(c.saldo)}</p>
        </div>
        {puedeEditar && !c.archivada && (
          <button type="button" onClick={onMover}
            className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold ring-1 lg:h-9 lg:min-h-0', c.saldo < 0 ? 'bg-gold text-carbon ring-gold' : 'text-muted ring-line hover:text-dark')}>
            <ArrowLeftRight size={15} aria-hidden /> Movimiento
          </button>
        )}
      </div>
      {c.saldo < 0 && <p className="text-xs font-normal text-gold-ink">Está en negativo: registrá el movimiento que falta (saldo al empezar, aporte, traslado…).</p>}
    </li>
  );
}
