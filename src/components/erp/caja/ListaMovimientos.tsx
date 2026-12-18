/**
 * ListaMovimientos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los últimos movimientos de dinero con su motivo: fecha,
 *            cuenta (y a cuál pasó si fue traslado), qué pasó, nota y
 *            monto en menta si entra o normal si sale.
 *
 * POR QUÉ EXISTE: Que se vea por qué cambió cada saldo; es lo mismo que
 *            después se le pasa al contador. Solo pinta.
 *
 * DEPENDE DE: lib/movimientosDinero.ts, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/caja/ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
import { ArrowLeftRight } from 'lucide-react';
import { VacioErp } from '@/components/erp/VacioErp';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { MOTIVOS } from '@/lib/movimientosDinero';
import type { Movimiento } from '@/types/facturas';

export function ListaMovimientos({ movimientos }: { movimientos: Movimiento[] }) {
  return (
    <section aria-labelledby="movimientos" className="flex flex-col gap-2">
      <h2 id="movimientos" className="text-lg font-semibold">Últimos movimientos</h2>
      {movimientos.length === 0 ? (
        <VacioErp
          Icon={ArrowLeftRight}
          mensaje="Todavía no hay movimientos. Cuando el banco cobre algo, pagués un gasto o pasés dinero de una cuenta a otra, registralo con «Movimiento»."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card bg-surface ring-1 ring-line">
          {movimientos.map((m) => (
            <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 px-4 py-3 lg:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.2fr)_9rem]">
              <p className="text-sm font-normal text-muted">{fechaCorta(m.fecha)}</p>
              <p className="row-start-2 truncate font-semibold lg:row-start-auto">{MOTIVOS[m.motivo].nombre}
                <span className="block text-xs font-normal text-muted">{m.destino ? `${m.cuenta} → ${m.destino}` : m.cuenta}</span>
              </p>
              <p className="col-span-2 row-start-3 truncate text-sm font-normal text-muted lg:col-span-1 lg:row-start-auto">{m.nota ?? '—'}</p>
              <p className={cn('tabular whitespace-nowrap row-span-2 text-right font-semibold lg:row-span-1', m.entra ? 'text-mint-dark' : '')}>
                {m.entra ? '+' : '−'}{formatCurrency(m.monto)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
