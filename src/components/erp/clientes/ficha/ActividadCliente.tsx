/**
 * ActividadCliente.tsx
 *
 * PROPÓSITO:  Últimas compras y abonos del cliente, en orden.
 * POR QUÉ EXISTE: Responde «¿qué ha pasado con este cliente?» en una sola lista.
 * DEPENDE DE: lib/actividadCliente.ts
 * USADO EN:   components/erp/clientes/ficha/ResumenCliente.tsx
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronDown, HandCoins, ShoppingBag } from 'lucide-react';
import type { Actividad } from '@/lib/actividadCliente';
import { cn } from '@/lib/cn';
import { fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { TARJETA_FICHA } from '../../productos/ficha/estilosFicha';
import { RenglonesCompra } from '../../ficha/ListaHistorial';
import { VacioErp } from '../../VacioErp';

function Dato({ a }: { a: Actividad }) {
  const abono = a.tipo === 'abono';
  const Icon = abono ? HandCoins : ShoppingBag;
  const debe = a.compra?.pendiente ?? 0;
  return (
    <>
      <Icon size={18} strokeWidth={1.75} className={cn('flex-none', abono ? 'text-mint-dark' : 'text-muted')} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-dark">{a.titulo}</span>
        <span className="block text-xs text-muted">{fechaCuenta(a.fecha)}{debe > 0 && <span className="font-medium text-gold-ink"> · Debe {formatCurrency(debe)}</span>}</span>
      </span>
      {a.monto !== null && <span className={cn('tabular flex-none text-sm font-semibold', abono ? 'text-mint-dark' : 'text-dark')}><CifraTabla monto={a.monto} prefijo={abono ? '+' : undefined} /></span>}
    </>
  );
}

// Una compra se abre para ver qué llevó.
function Renglon({ a }: { a: Actividad }) {
  if (!a.compra) return <li className="flex items-center gap-3 py-2.5"><Dato a={a} /><span className="w-4 flex-none" /></li>;
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-tile py-2.5 hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
          <Dato a={a} />
          <ChevronDown size={16} aria-hidden className="flex-none text-muted transition-transform group-open:rotate-180" />
        </summary>
        <RenglonesCompra c={a.compra} />
      </details>
    </li>
  );
}

export function ActividadCliente({ actividad }: { actividad: Actividad[] }) {
  return (
    <section className={TARJETA_FICHA} aria-label="Actividad reciente">
      <h2 className="text-base font-semibold text-dark">Actividad reciente</h2>
      {actividad.length === 0 ? <VacioErp compacto mensaje="Sin compras ni abonos este año." />
        : <ul className="flex flex-col divide-y divide-line">{actividad.map((a) => <Renglon key={`${a.tipo}-${a.id}`} a={a} />)}</ul>}
    </section>
  );
}
