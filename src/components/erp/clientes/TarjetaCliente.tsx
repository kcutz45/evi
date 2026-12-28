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
import { columnasCliente } from '@/lib/listaClientes';
import { rutaCliente } from '@/lib/routes';
import type { CuentaCliente } from '@/types/clientes';
import { Avatar } from '../ficha/Avatar';
import { EstadoCliente } from './EstadoCliente';

// Las mismas columnas que la cabecera de PantallaClientes.
export const COLUMNAS_CLIENTES = 'lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_6.5rem] lg:items-center lg:gap-4';

function Abonar({ c }: { c: CuentaCliente }) {
  if (c.debe <= 0) return <span className="hidden lg:block" aria-hidden />;
  return (
    <Link href={`${rutaCliente(c.id)}?abonar=1`} aria-label={`Abonar a ${c.nombre}`}
      className="relative z-10 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-mint px-3 text-xs font-semibold text-mint-ink hover:opacity-90 lg:h-8 lg:min-h-0">
      <HandCoins size={15} aria-hidden /> Abonar
    </Link>
  );
}

// En celular: nombre y saldo arriba, estado y «Abonar» abajo. En PC, una columna por dato.
export function TarjetaCliente({ cliente: c, foto }: { cliente: CuentaCliente; foto?: string }) {
  const k = columnasCliente(c);
  const saldo = <span className={cn('tabular whitespace-nowrap text-sm font-semibold', c.debe > 0 ? 'text-dark' : 'text-muted')}>{c.debe > 0 ? k.debe : 'Q0.00'}</span>;
  return (
    <li className={cn('relative flex flex-col gap-2.5 px-3 py-3 transition-colors hover:bg-light md:px-4', COLUMNAS_CLIENTES, c.archivado && 'opacity-75')}>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar nombre={c.nombre} foto={foto} />
        <div className="min-w-0 flex-1">
          <Link href={rutaCliente(c.id)} className="line-clamp-2 text-sm font-semibold leading-snug text-dark after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary">
            {c.nombre}{c.archivado && <span className="font-normal text-muted"> · Archivado</span>}
          </Link>
          <p className="truncate text-xs text-muted">{k.nit === 'Sin NIT' ? k.nit : `NIT ${k.nit}`}</p>
        </div>
        <span className="lg:hidden">{saldo}</span>
      </div>
      <p className="tabular hidden text-sm text-muted lg:block">{k.telefono}</p>
      <div className="flex items-center justify-between gap-2 lg:contents">
        <div><EstadoCliente debe={c.debe} vencido={c.vencido} bloqueado={c.bloqueado} /></div>
        <div className="hidden lg:block">
          {saldo}
          {c.vencido > 0 && <p className="tabular text-xs text-gold-ink">Vencido: {k.vencido}</p>}
        </div>
        <div className="hidden lg:block">
          <p className="tabular text-sm text-dark">{k.disponible === '—' ? 'Sin crédito' : k.disponible}</p>
          {k.disponible !== '—' && <p className="tabular text-xs text-muted">Límite {k.limite}</p>}
        </div>
        <Abonar c={c} />
      </div>
    </li>
  );
}
