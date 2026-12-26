/**
 * HabitosCliente.tsx
 *
 * PROPÓSITO:  «Cómo compra»: total del año, ticket promedio, veces que compró,
 *             cada cuánto viene, su día habitual y su última compra.
 * POR QUÉ EXISTE: Pedido del dueño (26-dic-2026) para conocer a cada cliente.
 * DEPENDE DE: lib/habitosCliente.ts
 * USADO EN:   components/erp/clientes/ficha/ResumenCliente.tsx
 */
import { CalendarCheck, CalendarDays, Receipt, Repeat, ShoppingBag, Wallet, type LucideIcon } from 'lucide-react';
import { enPlural } from '@/lib/catalogo';
import { fechaCuenta } from '@/lib/fiado';
import { formatCurrency } from '@/lib/formatCurrency';
import { habitosDe } from '@/lib/habitosCliente';
import type { CompraHistorial } from '@/types/historialCompras';

function Dato({ Icon, texto, valor }: { Icon: LucideIcon; texto: string; valor: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-card bg-light p-3 ring-1 ring-line sm:flex-row sm:items-center sm:gap-3">
      <span className="grid size-9 flex-none place-items-center rounded-full bg-primary-soft text-primary dark:text-dark"><Icon size={16} aria-hidden /></span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{texto}</dt>
        <dd className="tabular text-base font-semibold leading-snug tracking-tight text-dark first-letter:uppercase">{valor}</dd>
      </div>
    </div>
  );
}

export function HabitosCliente({ compras }: { compras: CompraHistorial[] }) {
  const h = habitosDe(compras);
  return (
    <section aria-label="Cómo compra" className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      <div>
        <h2 className="text-base font-semibold text-dark">Cómo compra</h2>
        <p className="text-xs text-muted">Compras de este año</p>
      </div>
      <dl className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
        <Dato Icon={Receipt} texto="Ticket promedio" valor={formatCurrency(h.promedio)} />
        <Dato Icon={ShoppingBag} texto="Veces que ha comprado" valor={`${h.compras} ${enPlural(h.compras, 'vez').replace('vezes', 'veces')}`} />
        <Dato Icon={Wallet} texto="Total comprado" valor={formatCurrency(h.total)} />
        <Dato Icon={Repeat} texto="Frecuencia" valor={h.cadaDias ? `Cada ${h.cadaDias === 1 ? 'día' : `${h.cadaDias} días`}` : 'Sin suficientes compras'} />
        <Dato Icon={CalendarDays} texto="Día habitual" valor={h.diaPreferido ?? 'Sin día fijo'} />
        <Dato Icon={CalendarCheck} texto="Última compra" valor={h.ultima ? fechaCuenta(h.ultima) : 'Ninguna'} />
      </dl>
    </section>
  );
}
