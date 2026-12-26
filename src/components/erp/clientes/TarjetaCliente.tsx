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
import { HandCoins } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { esSinNit } from '@/lib/fiado';
import { columnasCliente } from '@/lib/listaClientes';
import { rutaCliente } from '@/lib/routes';
import type { CuentaCliente } from '@/types/clientes';
import { CifraTabla } from '../CifraTabla';

// Las mismas columnas que la cabecera de PantallaClientes.
export const COLUMNAS_CLIENTES = 'lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,0.95fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)_6.5rem] lg:items-center lg:gap-3';

interface DatoProps {
  etiqueta: string;
  valor: string;
  className?: string;
  // Debajo del valor (p. ej. lo disponible del límite).
  nota?: string;
}

// Celda de la tabla de PC; en celular la fila ya resume NIT y teléfono en una línea.
// Sin <dt>/<dd>: la fila ya no es una lista de definiciones, el rótulo va para lector de pantalla.
function Dato({ etiqueta, valor, className, nota }: DatoProps) {
  return (
    <div className="hidden min-w-0 lg:block">
      <p className={cn('tabular truncate text-sm', className)}><span className="sr-only">{etiqueta}: </span>{valor}</p>
      {nota && <p className="tabular truncate text-xs text-muted">{nota}</p>}
    </div>
  );
}

function Abonar({ c }: { c: CuentaCliente }) {
  if (c.debe <= 0) return <span className="hidden lg:block" aria-hidden />;
  return (
    <Link href={`${rutaCliente(c.id)}?abonar=1`} aria-label={`Abonar a ${c.nombre}`}
      className="relative z-10 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-mint px-3 text-xs font-semibold text-mint-ink hover:opacity-90 lg:h-8 lg:min-h-0">
      <HandCoins size={15} aria-hidden /> Abonar
    </Link>
  );
}

export function TarjetaCliente({ cliente: c }: { cliente: CuentaCliente }) {
  const k = columnasCliente(c);
  return (
    <li className={cn('relative flex flex-col gap-2 px-3 py-2.5 transition-colors hover:bg-light/50 lg:px-3.5 lg:py-2',
      COLUMNAS_CLIENTES, c.archivado && 'opacity-75')}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <Link href={rutaCliente(c.id)} className="min-w-0 flex-1 truncate text-sm font-semibold leading-tight text-dark after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">
          {c.nombre}
          {c.archivado && <span className="ml-1.5 text-xs font-normal text-muted">· Archivado</span>}
        </Link>
        <span className={cn('tabular whitespace-nowrap text-sm font-semibold lg:hidden', c.debe > 0 ? 'text-dark' : 'text-mint-dark')}>{k.debe}</span>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted lg:contents">
        <p className="min-w-0 truncate lg:hidden">
          {k.nit}{k.telefono !== '—' ? ` · ${k.telefono}` : ''}{c.vencido > 0 ? ` · Vencido ${k.vencido}` : ''}
        </p>
        <Dato etiqueta="NIT" valor={k.nit} className={esSinNit(c.nit) ? 'text-muted' : 'font-mono'} />
        <Dato etiqueta="Teléfono" valor={k.telefono} />
        <div className={cn('hidden text-sm lg:block', c.debe > 0 ? 'font-semibold text-dark' : 'text-mint-dark')}>
          <CifraTabla monto={c.debe} ancho="min-w-[5rem]" />
        </div>
        <div className={cn('hidden text-sm lg:block', c.vencido > 0 ? 'font-semibold text-gold-ink' : 'text-muted')}>
          <CifraTabla monto={c.vencido} ancho="min-w-[5rem]" />
        </div>
        <Dato etiqueta="Límite" valor={k.limite} className={c.bloqueado ? 'text-gold-ink' : undefined}
          nota={k.disponible === '—' ? undefined : `Disp. ${k.disponible}`} />
        <Abonar c={c} />
      </div>
    </li>
  );
}
