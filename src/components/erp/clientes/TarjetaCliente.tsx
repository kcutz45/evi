/**
 * TarjetaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un cliente en la lista con vista compacta y detalle
 *            rápido desplegable (límite, disponible, contacto) más
 *            accesos directos a «Ver cuenta» y «Abonar».
 *
 * POR QUÉ EXISTE: En celular evita listas saturadas y permite revisar
 *            datos iniciales de un cliente o entrar directo a cobrarle.
 *
 * DEPENDE DE: components/ui/Badge, lib/fiado.ts, lib/formatCurrency.ts,
 *             lib/routes.ts
 * USADO EN:   components/erp/clientes/PantallaClientes.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, ChevronRight, HandCoins, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { disponible, esSinNit } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { rutaCliente } from '@/lib/routes';
import type { CuentaCliente } from '@/types/clientes';

function etiquetaCredito(c: CuentaCliente): string {
  if (c.bloqueado) return 'Crédito bloqueado';
  if (c.limite <= 0) return 'Sin crédito';
  return `Límite ${formatCurrency(c.limite)}${c.dias > 0 ? ` · ${c.dias} d` : ''}`;
}

function Deuda({ c }: { c: CuentaCliente }) {
  if (c.debe <= 0) return <p className="whitespace-nowrap text-xs font-medium text-mint-dark">Al día</p>;
  return (
    <div className="flex-none text-right">
      <p className="tabular whitespace-nowrap text-base font-semibold text-dark">{formatCurrency(c.debe)}</p>
      {c.vencido > 0 && <p className="tabular whitespace-nowrap text-xs font-medium text-gold-ink">{formatCurrency(c.vencido)} vencido</p>}
    </div>
  );
}

function DetalleRapido({ c }: { c: CuentaCliente }) {
  const disp = c.bloqueado ? 'Bloqueado' : c.limite > 0 ? formatCurrency(disponible(c)) : 'Sin crédito';
  return (
    <div className="border-t border-line bg-light/60 px-3 py-3 md:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Badge tone={c.bloqueado ? 'gold' : c.limite > 0 ? 'mint' : 'neutral'}>{etiquetaCredito(c)}</Badge>
        <span className="tabular text-muted">
          Disponible: <strong className="font-semibold text-dark">{disp}</strong>
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={rutaCliente(c.id)}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-tile bg-fuerte px-3.5 text-sm font-medium text-fuerte-ink transition-colors hover:bg-fuerte-soft">
          <span>Ver cuenta</span>
          <ChevronRight size={15} aria-hidden />
        </Link>
        {c.debe > 0 && (
          <Link href={`${rutaCliente(c.id)}?abonar=1`}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-tile bg-mint px-3.5 text-sm font-semibold text-mint-ink transition-colors hover:opacity-90">
            <HandCoins size={16} aria-hidden />
            <span>Abonar</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function TarjetaCliente({ cliente: c }: { cliente: CuentaCliente }) {
  const [abierto, setAbierto] = useState(false);
  const sub = [esSinNit(c.nit) ? 'Sin NIT' : `NIT ${c.nit}`, c.telefono ? `Tel. ${c.telefono}` : null, c.archivado ? 'Archivado' : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <li className={cn('overflow-hidden rounded-card bg-surface ring-1 ring-line transition-colors', c.archivado && 'opacity-75')}>
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}
        className="flex min-h-11 w-full flex-wrap items-center gap-x-2.5 gap-y-1.5 p-3 text-left transition-colors hover:bg-light focus-visible:outline-none min-[375px]:flex-nowrap md:gap-3 md:p-4">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-light text-muted" aria-hidden>
          <UserRound size={18} />
        </span>
        <div className="min-w-[9rem] flex-1">
          <p className="truncate text-sm font-semibold leading-tight text-dark md:text-base">{c.nombre}</p>
          <p className="mt-0.5 truncate text-xs text-muted">{sub}</p>
        </div>
        <div className="ml-auto flex flex-none items-center gap-2">
          <Deuda c={c} />
          <ChevronDown size={17} className={cn('flex-none text-muted-soft transition-transform', abierto && 'rotate-180')} aria-hidden />
        </div>
      </button>
      {abierto && <DetalleRapido c={c} />}
    </li>
  );
}
