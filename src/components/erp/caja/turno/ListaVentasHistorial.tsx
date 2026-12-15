/**
 * ListaVentasHistorial.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista de filas y estado vacío del registro histórico de
 *            ventas en /caja (Detalle, Ticket 80 mm y Anular separado en
 *            tono dorado si la venta pertenece al turno abierto).
 *
 * POR QUÉ EXISTE: Separa el listado de PanelVentasCaja.tsx para
 *            mantener ambos archivos por debajo de 150 líneas y asegurar
 *            botones táctiles de al menos 44 px en celular.
 *
 * DEPENDE DE: Button, lib/historialCaja.ts, lib/dates.ts,
 *             lib/formasPago.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/PanelVentasCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Ban, Eye, Printer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import { aVentaTurno, type FiltroPeriodoVenta } from '@/lib/historialCaja';
import type { VentaTurno } from '@/lib/ventaSchemas';
import type { VentaHistorial } from '@/types/historialCaja';

const BTN_DETALLE =
  'inline-flex size-11 items-center justify-center gap-1.5 rounded-tile bg-light text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:order-5 lg:h-9 lg:w-10 xl:w-[5rem] xl:px-2.5';
const BTN_TICKET =
  'inline-flex size-11 items-center justify-center gap-1.5 rounded-tile bg-light text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:order-6 lg:h-9 lg:w-10 xl:w-[5rem] xl:px-2.5';
const BTN_ANULAR =
  'inline-flex size-11 items-center justify-center gap-1.5 rounded-tile bg-gold-soft text-xs font-medium text-gold-ink ring-1 ring-gold-dark/25 transition-colors hover:bg-gold/25 lg:order-7 lg:h-9 lg:w-10 xl:w-[5rem] xl:px-2.5';

function AccionesVenta({ etiqueta, puedeAnular, anulada, esTurnoAbierto, onVerDetalle, onVerTicket, onAnular }: {
  etiqueta: string; puedeAnular: boolean; anulada: boolean; esTurnoAbierto: boolean;
  onVerDetalle: () => void; onVerTicket: () => void; onAnular: () => void;
}) {
  return (
    <div className="flex flex-none items-center gap-1.5 lg:contents">
      <button type="button" className={BTN_DETALLE} aria-label={`Ver detalle de ${etiqueta}`} onClick={onVerDetalle}>
        <Eye size={15} aria-hidden /><span className="hidden xl:inline">Detalle</span>
      </button>
      <button type="button" className={BTN_TICKET} aria-label={`Ver ticket de ${etiqueta}`} onClick={onVerTicket}>
        <Printer size={15} aria-hidden /><span className="hidden xl:inline">Ticket</span>
      </button>
      {puedeAnular && !anulada && esTurnoAbierto ? (
        <button type="button" className={BTN_ANULAR} aria-label={`Anular ${etiqueta}`} onClick={onAnular}>
          <Ban size={15} aria-hidden /><span className="hidden xl:inline">Anular</span>
        </button>
      ) : (
        <span className="hidden h-9 w-10 lg:order-7 lg:inline-block xl:w-[5rem]" aria-hidden />
      )}
    </div>
  );
}

function FilaVenta({ v, esTurnoAbierto, puedeAnular, onVerDetalle, onVerTicket, onAnular }: {
  v: VentaHistorial; esTurnoAbierto: boolean; puedeAnular: boolean;
  onVerDetalle: () => void; onVerTicket: () => void; onAnular: () => void;
}) {
  const anulada = v.estado === 'anulada';
  const formas = v.formas.length > 0 ? v.formas.map(nombreFormaPago).join(', ') : 'Sin pago registrado';
  return (
    <li className="rounded-tile bg-surface px-3 py-2.5 ring-1 ring-line lg:grid lg:grid-cols-[8.75rem_6.5rem_minmax(0,1fr)_5.75rem_2.5rem_2.5rem_2.5rem] lg:items-center lg:gap-2 lg:px-4 lg:py-2.5 xl:grid-cols-[9.25rem_7rem_minmax(0,1fr)_6.25rem_5rem_5rem_5rem] xl:gap-2.5">
      <div className="flex items-baseline justify-between gap-2 lg:contents">
        <div className="flex min-w-0 items-center gap-1.5 overflow-hidden lg:contents">
          <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold lg:order-1">
            <span className={cn('tabular whitespace-nowrap', anulada && 'text-muted line-through')}>{v.numero ?? 'Sin número'}</span>
            {anulada && <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">Anulada</span>}
          </p>
          <span className="whitespace-nowrap text-xs font-normal text-muted lg:order-2">
            {diaDeMarcaGT(v.hora)} · {horaGT(v.hora)}
          </span>
        </div>
        <span className={cn('tabular whitespace-nowrap text-base font-semibold lg:order-4 lg:text-right lg:text-sm', anulada && 'text-muted line-through')}>
          {formatCurrency(v.total)}
        </span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 lg:mt-0 lg:contents">
        <div className="flex min-w-0 flex-1 flex-col lg:order-3 lg:flex-row lg:items-center lg:gap-1.5">
          <p className="truncate text-xs text-muted">
            {v.clienteNombre}{v.clienteNit !== 'CF' ? ` (NIT ${v.clienteNit})` : ' (CF)'}
          </p>
          <span className="hidden shrink-0 text-xs text-muted lg:inline" aria-hidden>·</span>
          <p className="mt-0.5 truncate text-xs font-medium text-dark/80 lg:mt-0 lg:font-normal lg:text-muted">{formas}</p>
        </div>
        <AccionesVenta etiqueta={v.numero ?? 'venta'} puedeAnular={puedeAnular} anulada={anulada}
          esTurnoAbierto={esTurnoAbierto} onVerDetalle={onVerDetalle} onVerTicket={onVerTicket} onAnular={onAnular} />
      </div>
    </li>
  );
}

interface ListaVentasHistorialProps {
  filtradas: VentaHistorial[];
  periodo: FiltroPeriodoVenta;
  turnoAbiertoId: string | null;
  puedeAnular: boolean;
  onTodos: () => void;
  onVerDetalle: (v: VentaTurno, abierto: boolean) => void;
  onVerTicket: (v: VentaTurno) => void;
  onAnular: (v: VentaTurno) => void;
}

export function ListaVentasHistorial(p: ListaVentasHistorialProps) {
  if (p.filtradas.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-card bg-surface px-6 py-10 text-center ring-1 ring-line">
        <p className="font-semibold text-dark">Sin ventas para mostrar con este filtro</p>
        <p className="text-xs text-muted">Ajustá el período, el estado o el término de búsqueda.</p>
        {p.periodo !== 'todas' && <Button variant="soft" onClick={p.onTodos}>Ver todo el historial</Button>}
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {p.filtradas.map((v) => {
        const vt = aVentaTurno(v);
        const esAbierto = p.turnoAbiertoId !== null && v.cashSessionId === p.turnoAbiertoId;
        return (
          <FilaVenta key={v.id} v={v} esTurnoAbierto={esAbierto} puedeAnular={p.puedeAnular}
            onVerDetalle={() => p.onVerDetalle(vt, esAbierto)} onVerTicket={() => p.onVerTicket(vt)} onAnular={() => p.onAnular(vt)} />
        );
      })}
    </ul>
  );
}
