/**
 * TarjetaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un cliente en la lista. En PC es un renglón con columnas
 *            (Cliente, NIT, Teléfono, Debe, Vencido, Límite, Abonar); en
 *            celular, una tarjeta con esos mismos datos rotulados.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver a sus clientes como
 *            lista ordenada, sin abrir cada uno para saber cuánto debe.
 *            Toda la fila abre la cuenta; «Abonar» va directo a cobrar.
 *
 * DEPENDE DE: lib/listaClientes.ts, lib/routes.ts
 * USADO EN:   components/erp/clientes/PantallaClientes.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, HandCoins, UserRound } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { esSinNit } from '@/lib/fiado';
import { columnasCliente } from '@/lib/listaClientes';
import { rutaCliente } from '@/lib/routes';
import type { CuentaCliente } from '@/types/clientes';

// Las mismas columnas que la cabecera de PantallaClientes.
export const COLUMNAS_CLIENTES = 'lg:grid lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,1.4fr)_7rem] lg:items-center lg:gap-4';

interface DatoProps {
  etiqueta: string;
  valor: string;
  className?: string;
  // Debajo, solo en PC (en celular ya va como dato aparte).
  nota?: string;
  soloMovil?: boolean;
}

function Dato({ etiqueta, valor, className, nota, soloMovil }: DatoProps) {
  return (
    <div className={cn('min-w-0', soloMovil && 'lg:hidden')}>
      <dt className="text-xs text-muted lg:sr-only">{etiqueta}</dt>
      <dd className={cn('tabular truncate text-sm', className)}>{valor}</dd>
      {nota && <dd className="tabular hidden truncate text-xs text-muted lg:block">{nota}</dd>}
    </div>
  );
}

function Abonar({ c }: { c: CuentaCliente }) {
  if (c.debe <= 0) return <span className="hidden lg:block" aria-hidden />;
  return (
    <Link href={`${rutaCliente(c.id)}?abonar=1`} aria-label={`Abonar a ${c.nombre}`}
      className="relative z-10 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-mint px-3 text-sm font-semibold text-mint-ink hover:opacity-90 lg:min-h-9">
      <HandCoins size={16} aria-hidden /> Abonar
    </Link>
  );
}

export function TarjetaCliente({ cliente: c }: { cliente: CuentaCliente }) {
  const k = columnasCliente(c);
  return (
    <li className={cn('relative flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line hover:ring-primary lg:px-4 lg:py-3',
      COLUMNAS_CLIENTES, c.archivado && 'opacity-75')}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-light text-muted" aria-hidden><UserRound size={18} /></span>
        <div className="min-w-0 flex-1">
          {/* El enlace cubre toda la fila (after:inset-0); Abonar queda encima. */}
          <Link href={rutaCliente(c.id)} className="line-clamp-2 text-base font-semibold leading-tight text-dark after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">
            {c.nombre}
          </Link>
          {c.archivado && <p className="text-xs text-muted">Archivado</p>}
        </div>
        <ChevronRight size={18} className="flex-none text-muted lg:hidden" aria-hidden />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-tile bg-light px-3 py-2.5 sm:grid-cols-3 md:grid-cols-2 lg:contents">
        <Dato etiqueta="NIT" valor={k.nit} className={esSinNit(c.nit) ? 'text-muted' : 'font-mono'} />
        <Dato etiqueta="Teléfono" valor={k.telefono} />
        <Dato etiqueta="Debe" valor={k.debe} className={c.debe > 0 ? 'font-semibold text-dark' : 'text-mint-dark'} />
        <Dato etiqueta="Vencido" valor={k.vencido} className={c.vencido > 0 ? 'font-semibold text-gold-ink' : 'text-muted'} />
        <Dato etiqueta="Límite" valor={k.limite} className={c.bloqueado ? 'text-gold-ink' : undefined}
          nota={k.disponible === '—' ? undefined : `Disponible ${k.disponible}`} />
        <Dato etiqueta="Disponible" valor={k.disponible} soloMovil />
      </dl>
      <Abonar c={c} />
    </li>
  );
}
