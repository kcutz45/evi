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

const BTN_FILA =
  'inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-light px-3 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track md:min-h-9 md:px-2.5';
const BTN_ANULAR =
  'ml-1.5 inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-gold-soft px-3 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/25 transition-colors hover:bg-gold/25 md:min-h-9 md:px-2.5';

function FilaVenta({ v, esTurnoAbierto, puedeAnular, onVerDetalle, onVerTicket, onAnular }: {
  v: VentaHistorial; esTurnoAbierto: boolean; puedeAnular: boolean;
  onVerDetalle: () => void; onVerTicket: () => void; onAnular: () => void;
}) {
  const anulada = v.estado === 'anulada';
  const etiqueta = v.numero ?? 'venta';
  const formas = v.formas.length > 0 ? v.formas.map(nombreFormaPago).join(', ') : 'Sin pago registrado';
  return (
    <li className="flex flex-col gap-2.5 rounded-tile bg-surface px-4 py-3 ring-1 ring-line sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1 break-words">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
          <span className={cn('tabular', anulada && 'line-through opacity-60')}>{v.numero ?? 'Sin número'}</span>
          <span className="whitespace-nowrap font-normal text-muted">{diaDeMarcaGT(v.hora)} · {horaGT(v.hora)}</span>
          {anulada && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">Anulada</span>}
        </p>
        <p className="text-xs text-muted">
          {v.clienteNombre}{v.clienteNit !== 'CF' ? ` (NIT ${v.clienteNit})` : ' (CF)'} · {formas}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn('mr-1 text-base font-semibold tabular', anulada && 'line-through opacity-60')}>
          {formatCurrency(v.total)}
        </span>
        <button type="button" className={BTN_FILA} aria-label={`Ver detalle de ${etiqueta}`} onClick={onVerDetalle}>
          <Eye size={14} aria-hidden /> Detalle
        </button>
        <button type="button" className={BTN_FILA} aria-label={`Ver e imprimir ticket de ${etiqueta}`} onClick={onVerTicket}>
          <Printer size={14} aria-hidden /> Ticket
        </button>
        {puedeAnular && !anulada && esTurnoAbierto && (
          <button type="button" className={BTN_ANULAR} aria-label={`Anular ${etiqueta}`} onClick={onAnular}>
            <Ban size={14} aria-hidden /> Anular
          </button>
        )}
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
    <ul className="grid grid-cols-1 gap-2 xl:grid-cols-2">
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
