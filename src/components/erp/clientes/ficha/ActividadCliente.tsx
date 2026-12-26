/**
 * ActividadCliente.tsx
 *
 * PROPÓSITO:  Últimas compras y abonos del cliente, en orden.
 * POR QUÉ EXISTE: Responde «¿qué ha pasado con este cliente?» en una sola lista.
 * DEPENDE DE: lib/actividadCliente.ts
 * USADO EN:   components/erp/clientes/ficha/ResumenCliente.tsx
 */
import { HandCoins, ShoppingBag } from 'lucide-react';
import type { Actividad } from '@/lib/actividadCliente';
import { cn } from '@/lib/cn';
import { fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { TARJETA_FICHA } from '../../productos/ficha/estilosFicha';
import { VacioErp } from '../../VacioErp';

function Renglon({ a }: { a: Actividad }) {
  const abono = a.tipo === 'abono';
  const Icon = abono ? HandCoins : ShoppingBag;
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className={cn('grid size-10 flex-none place-items-center rounded-full', abono ? 'bg-mint-soft text-mint-dark' : 'bg-primary-soft text-primary dark:text-dark')}><Icon size={17} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-dark">{a.titulo}</span>
        <span className="block text-xs text-muted">{fechaCuenta(a.fecha)}</span>
      </span>
      {a.monto !== null && <span className={cn('tabular flex-none text-sm font-semibold', abono ? 'text-mint-dark' : 'text-dark')}>{abono ? '+' : ''}{formatCurrency(a.monto)}</span>}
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
