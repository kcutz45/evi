/**
 * ListaVentasTurno.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las ventas del turno abierto, de la más nueva a la más
 *            vieja: número, hora, cliente, forma de pago, total y
 *            acciones para ver/reimprimir ticket (80 mm) o anular.
 *
 * POR QUÉ EXISTE: Desde aquí se revisa el turno, se reimprime un
 *            comprobante y se anula una venta (Parte F). Solo pinta.
 *
 * DEPENDE DE: lib/dates.ts, lib/formasPago.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
import { Ban, Printer, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { forwardRef } from 'react';
import { cn } from '@/lib/cn';
import { horaGT } from '@/lib/dates';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_VENDER } from '@/lib/routes';
import type { VentaTurno } from '@/lib/ventaSchemas';

interface FilaProps {
  v: VentaTurno;
  puedeAnular: boolean;
  onVerTicket: (v: VentaTurno) => void;
  onAnular: (v: VentaTurno) => void;
}

const BTN_ACCION =
  'inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-light px-3 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track md:min-h-9 md:px-2.5';
const BTN_ANULAR =
  'ml-1.5 inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-gold-soft px-3 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/25 transition-colors hover:bg-gold/25 md:min-h-9 md:px-2.5';

function Fila({ v, puedeAnular, onVerTicket, onAnular }: FilaProps) {
  const anulada = v.estado === 'anulada';
  const etiqueta = v.numero ?? 'venta';
  return (
    <li className="flex flex-wrap items-center justify-between gap-2.5 rounded-tile bg-surface px-4 py-3 ring-1 ring-line">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
          <span className={cn(anulada && 'line-through opacity-60')}>{v.numero ?? 'Sin número'}</span>
          {v.hora && <span className="whitespace-nowrap font-medium text-muted">{horaGT(v.hora)}</span>}
          {anulada && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">Anulada</span>}
        </p>
        <p className="text-xs font-normal text-muted">
          {[v.cliente, ...v.formas.map(nombreFormaPago)].join(' · ')}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn('text-base font-semibold tabular', anulada && 'line-through opacity-60')}>{formatCurrency(v.total)}</span>
        <button type="button" className={BTN_ACCION} aria-label={`Ver e imprimir ticket de ${etiqueta}`} onClick={() => onVerTicket(v)}>
          <Printer size={14} aria-hidden /> Ticket
        </button>
        {puedeAnular && !anulada && (
          <button type="button" className={BTN_ANULAR} aria-label={`Anular ${etiqueta}`} onClick={() => onAnular(v)}>
            <Ban size={14} aria-hidden /> Anular
          </button>
        )}
      </div>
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
        <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-10 text-center ring-1 ring-line">
          <p className="font-semibold text-muted">Aún no hay ventas registradas en este turno.</p>
          <Link href={RUTA_VENDER} className="inline-flex min-h-11 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:opacity-90">
            <ShoppingCart size={18} aria-hidden /> Ir a punto de venta
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-2 xl:grid-cols-2">
          {ventas.map((v) => <Fila key={v.id} v={v} puedeAnular={puedeAnular} onVerTicket={onVerTicket} onAnular={onAnular} />)}
        </ul>
      )}
    </section>
  );
});
