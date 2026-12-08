/**
 * TarjetaCliente.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un cliente en la lista: nombre, NIT (o «Sin NIT»), cuánto
 *            debe, si tiene algo vencido y su fiado. Abre su cuenta.
 *
 * POR QUÉ EXISTE: La tienda busca primero a quién cobrarle; lo que debe
 *            y lo vencido se ven sin entrar.
 *
 * DEPENDE DE: components/ui/Badge, lib/fiado.ts, lib/formatCurrency.ts, lib/routes.ts
 * USADO EN:   components/erp/clientes/PantallaClientes.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, UserRound } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { esSinNit, textoCredito } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { rutaCliente } from '@/lib/routes';
import type { CuentaCliente } from '@/types/clientes';

const TARJETA = 'flex min-h-11 items-center gap-3 rounded-card bg-surface p-4 ring-1 ring-line transition-colors '
  + 'hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuerte';

function Deuda({ c }: { c: CuentaCliente }) {
  if (c.debe <= 0) return <p className="text-sm text-muted">Al día</p>;
  return (
    <div className="text-right">
      <p className="tabular text-lg font-semibold text-dark">{formatCurrency(c.debe)}</p>
      {c.vencido > 0 && <p className="tabular text-xs font-medium text-gold-ink">{formatCurrency(c.vencido)} vencido</p>}
    </div>
  );
}

export function TarjetaCliente({ cliente: c }: { cliente: CuentaCliente }) {
  return (
    <li>
      <Link href={rutaCliente(c.id)}
        className={cn(TARJETA, c.archivado && 'opacity-75')}>
        <span className="grid size-11 flex-none place-items-center rounded-tile bg-light text-muted" aria-hidden><UserRound size={20} /></span>
        <div className="min-w-0 flex-1">
          <p className="break-words font-semibold leading-tight text-dark">{c.nombre}</p>
          <p className="text-sm text-muted">{esSinNit(c.nit) ? 'Sin NIT' : `NIT ${c.nit}`}{c.archivado && ' · archivado'}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone={c.bloqueado ? 'gold' : c.limite > 0 ? 'mint' : 'neutral'}>{textoCredito(c)}</Badge>
          </div>
        </div>
        <Deuda c={c} />
        <ChevronRight size={18} className="flex-none text-muted-soft" aria-hidden />
      </Link>
    </li>
  );
}
