/**
 * ListaVentasTurno.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las ventas del turno abierto en 1 sola columna compacta
 *            desplegable para ver detalles rápidos sin perder orden al
 *            crecer el turno, con Ticket y Anular alineados.
 *
 * POR QUÉ EXISTE: Desde aquí se revisa el turno, se reimprime un
 *            comprobante y se anula una venta (Parte F). Solo pinta.
 *
 * DEPENDE DE: lib/dates.ts, lib/formasPago.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Ban, ChevronDown, Printer, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { forwardRef, useState } from 'react';
import { VacioErp } from '@/components/erp/VacioErp';
import { cn } from '@/lib/cn';
import { horaGT } from '@/lib/dates';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_VENDER } from '@/lib/routes';
import type { VentaTurno } from '@/lib/ventaSchemas';
import { CifraTabla } from '../../CifraTabla';

interface FilaProps {
  v: VentaTurno;
  puedeAnular: boolean;
  onVerTicket: (v: VentaTurno) => void;
  onAnular: (v: VentaTurno) => void;
}

const BTN_ACCION =
  'inline-flex size-11 items-center justify-center gap-1.5 rounded-tile bg-light text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:order-6 lg:h-9 lg:w-[5.25rem] lg:px-2.5';
const BTN_ANULAR =
  'inline-flex size-11 items-center justify-center gap-1.5 rounded-tile bg-gold-soft text-xs font-medium text-gold-ink ring-1 ring-gold-dark/25 transition-colors hover:bg-gold/25 lg:order-7 lg:h-9 lg:w-[5.25rem] lg:px-2.5';

function AccionesFila({ v, etiqueta, anulada, puedeAnular, onVerTicket, onAnular }: {
  v: VentaTurno; etiqueta: string; anulada: boolean; puedeAnular: boolean;
  onVerTicket: (v: VentaTurno) => void; onAnular: (v: VentaTurno) => void;
}) {
  return (
    <div className="flex flex-none items-center gap-1.5 lg:contents">
      <button type="button" className={BTN_ACCION} aria-label={`Ver ticket de ${etiqueta}`} onClick={() => onVerTicket(v)}>
        <Printer size={15} aria-hidden /><span className="hidden lg:inline">Ticket</span>
      </button>
      {puedeAnular && !anulada ? (
        <button type="button" className={BTN_ANULAR} aria-label={`Anular ${etiqueta}`} onClick={() => onAnular(v)}>
          <Ban size={15} aria-hidden /><span className="hidden lg:inline">Anular</span>
        </button>
      ) : (
        <span className="hidden h-9 w-[5.25rem] lg:order-7 lg:inline-block" aria-hidden />
      )}
    </div>
  );
}

function DetalleVentaExpandida({ v, anulada }: { v: VentaTurno; anulada: boolean }) {
  const formas = v.formas.length > 0 ? v.formas.map(nombreFormaPago).join(', ') : 'Sin pago registrado';
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2 text-xs text-muted">
      <span><b className="font-medium text-dark">Cliente:</b> {v.cliente}</span>
      <span><b className="font-medium text-dark">Pago:</b> {formas}</span>
      {v.hora && <span><b className="font-medium text-dark">Hora:</b> {horaGT(v.hora)}</span>}
      <span><b className="font-medium text-dark">Estado:</b> {anulada ? 'Anulada' : 'Confirmada'}</span>
    </div>
  );
}

function Fila({ v, puedeAnular, onVerTicket, onAnular }: FilaProps) {
  const [abierta, setAbierta] = useState(false);
  const anulada = v.estado === 'anulada';
  const etiqueta = v.numero ?? 'venta';
  const resumen = [v.cliente, ...v.formas.map(nombreFormaPago)].join(' · ');
  const resumenMovil = [v.hora ? horaGT(v.hora) : null, resumen].filter(Boolean).join(' · ');
  return (
    <li className="rounded-tile bg-surface px-3 py-2 ring-1 ring-line lg:px-4">
      <div className="flex items-center gap-2 lg:grid lg:grid-cols-[1.25rem_9.25rem_5rem_minmax(0,1fr)_6.75rem_5.25rem_5.25rem] lg:items-center lg:gap-2.5">
        <button type="button" aria-expanded={abierta} aria-label={`Ver detalles de ${etiqueta}`} onClick={() => setAbierta((x) => !x)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-tile text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:col-span-5 lg:grid lg:grid-cols-subgrid">
          <ChevronDown size={14} className={cn('shrink-0 text-muted transition-transform lg:order-1', abierta && 'rotate-180')} aria-hidden />
          {/* El botón sigue siendo una caja (subgrid en PC): «contents» le quitaría el rol y el foco. */}
          <span className="block min-w-0 flex-1 lg:contents">
            <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold lg:order-2">
              <span className={cn('tabular truncate whitespace-nowrap', anulada && 'text-muted line-through')}>{v.numero ?? 'Sin número'}</span>
              {anulada && <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">Anulada</span>}
            </span>
            {v.hora ? <span className="hidden whitespace-nowrap text-xs font-medium text-muted lg:order-3 lg:inline">{horaGT(v.hora)}</span>
              : <span className="hidden lg:order-3 lg:inline" aria-hidden />}
            <span className="block truncate text-xs font-normal text-muted lg:hidden">{resumenMovil}</span>
            <span className="hidden truncate text-xs font-normal text-muted lg:order-4 lg:block">{resumen}</span>
          </span>
          <span className={cn('tabular shrink-0 whitespace-nowrap text-sm font-semibold lg:hidden', anulada && 'text-muted line-through')}>
            {formatCurrency(v.total)}
          </span>
          <span className={cn('hidden text-sm font-semibold lg:order-5 lg:block', anulada && 'text-muted line-through')}>
            <CifraTabla monto={v.total} />
          </span>
        </button>
        <AccionesFila v={v} etiqueta={etiqueta} anulada={anulada} puedeAnular={puedeAnular} onVerTicket={onVerTicket} onAnular={onAnular} />
      </div>
      {abierta && <DetalleVentaExpandida v={v} anulada={anulada} />}
    </li>
  );
}

interface ListaVentasTurnoProps {
  ventas: VentaTurno[];
  puedeAnular: boolean;
  onVerTicket: (v: VentaTurno) => void;
  onAnular: (v: VentaTurno) => void;
}

export const ListaVentasTurno = forwardRef<HTMLElement, ListaVentasTurnoProps>(function ListaVentasTurno(
  { ventas, puedeAnular, onVerTicket, onAnular },
  ref,
) {
  return (
    <section ref={ref} aria-label="Ventas del turno" className="flex scroll-mt-4 flex-col gap-2">
      <h2 className="text-lg font-semibold tracking-tight">Ventas del turno</h2>
      {ventas.length === 0 ? (
        <VacioErp
          Icon={ShoppingCart}
          mensaje="Aún no hay ventas registradas en este turno."
          accion={(
            <Link href={RUTA_VENDER} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:opacity-90">
              <ShoppingCart size={18} aria-hidden /> Ir a punto de venta
            </Link>
          )}
        />
      ) : (
        <ul className="flex flex-col gap-1.5">
          {ventas.map((v) => <Fila key={v.id} v={v} puedeAnular={puedeAnular} onVerTicket={onVerTicket} onAnular={onAnular} />)}
        </ul>
      )}
    </section>
  );
});
