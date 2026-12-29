/**
 * HojaDetalleVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana modal para inspeccionar el detalle completo de una
 *            venta del registro histórico (estado, fecha, cliente,
 *            productos, sabores, pagos y motivo de anulación) con
 *            accesos directos a reimprimir ticket 80 mm o anular.
 *
 * POR QUÉ EXISTE: Permite auditar cualquier venta histórica sin editar
 *            documentos confirmados (07_ventas.sql) reutilizando
 *            useTicketVenta.
 *
 * DEPENDE DE: Hoja, Button, FranjaNumeros, hooks/useTicketVenta.ts, lib/ticketImpresion.ts,
 *             lib/cifrasDetalle.ts,
 *             lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/ModalesCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { Ban, Loader2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { useTicketVenta } from '@/hooks/useTicketVenta';
import { cifrasDeVenta } from '@/lib/cifrasDetalle';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { fechaHoraTicketGT, type DatosTicket80mm, type EmpresaTicket } from '@/lib/ticketImpresion';
import type { VentaTurno } from '@/lib/ventaSchemas';
import { FranjaNumeros } from '../../FranjaNumeros';
import { RenglonesVenta } from '../../vender/RenglonesVenta';

interface HojaDetalleVentaProps {
  companyId: string;
  venta: VentaTurno;
  empresa: EmpresaTicket;
  puedeAnularAhora: boolean;
  onImprimir: () => void;
  onAnular: () => void;
  onCerrar: () => void;
}

function CabeceraDetalle({ ticket }: { ticket: DatosTicket80mm }) {
  const anulada = ticket.estado === 'anulada';
  return (
    <div className="flex flex-col gap-2 rounded-tile bg-light p-3.5 text-left ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="tabular text-sm font-semibold text-dark">{ticket.numero}</span>
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium',
          anulada ? 'bg-gold-soft text-gold-ink' : 'bg-mint-soft text-mint-dark')}>
          {anulada ? 'Anulada' : 'Confirmada'}
        </span>
      </div>
      <p className="text-xs text-muted">{fechaHoraTicketGT(ticket.fechaIso)}</p>
      <p className="text-xs font-medium text-dark">
        {ticket.clienteNombre} · <span className="font-mono text-muted">NIT {ticket.clienteNit}</span>
      </p>
      {anulada && ticket.motivoAnulacion && (
        <p className="rounded-tile bg-gold-soft px-2.5 py-1.5 text-xs text-gold-ink">
          Motivo de anulación: {ticket.motivoAnulacion}
        </p>
      )}
    </div>
  );
}

function LineasDetalle({ ticket }: { ticket: DatosTicket80mm }) {
  return (
    <ul className="divide-y divide-line rounded-tile bg-light px-3.5 text-left text-xs ring-1 ring-line">
      {ticket.lineas.map((l, i) => (
        <li key={`${l.titulo}-${i}`} className="py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold text-dark">{l.titulo}</span>
            {!l.renglones && <span className="shrink-0 font-semibold text-dark"><CifraTabla monto={l.subtotal} ancho="min-w-[4.5rem]" /></span>}
          </div>
          {l.renglones && <RenglonesVenta renglones={l.renglones} />}
          {l.detallePrecio && <p className="mt-0.5 text-xs text-muted">{l.detallePrecio}</p>}
          {l.sabores.map((s, si) => <p key={`${s}-${si}`} className="mt-0.5 pl-2 text-xs text-muted">· {s}</p>)}
        </li>
      ))}
    </ul>
  );
}

function PagosDetalle({ ticket }: { ticket: DatosTicket80mm }) {
  const anulada = ticket.estado === 'anulada';
  return (
    <dl className="divide-y divide-line rounded-tile bg-light px-3.5 text-xs ring-1 ring-line">
      {ticket.descuento > 0 && (
        <div className="flex justify-between py-2 text-muted">
          <dt>Descuento aplicado</dt>
          <dd><CifraTabla monto={ticket.descuento} prefijo="−" ancho="min-w-[4.5rem]" /></dd>
        </div>
      )}
      {ticket.pagos.map((p, i) => (
        <div key={`${p.metodo}-${i}`} className="flex justify-between gap-2 py-2">
          <dt className="text-muted">
            {p.metodo}{p.referencia ? ` · Ref. ${p.referencia}` : ''}{anulada ? ' (anulado)' : ''}
          </dt>
          <dd className="font-medium text-dark"><CifraTabla monto={p.monto} ancho="min-w-[4.5rem]" /></dd>
        </div>
      ))}
      <div className="flex justify-between py-2.5 text-sm font-semibold text-dark">
        <dt>Total del comprobante</dt>
        <dd><CifraTabla monto={ticket.total} ancho="min-w-[4.5rem]" /></dd>
      </div>
    </dl>
  );
}

export function HojaDetalleVenta(props: HojaDetalleVentaProps) {
  const { ticket, isLoading, error, recargar } = useTicketVenta(props.companyId, props.venta.id, props.empresa);
  return (
    <Hoja tamano="medio" titulo={`Detalle ${props.venta.numero ?? 'de venta'}`}
      subtitulo="Registro íntegro de líneas, sabores y pagos recibidos." onCerrar={props.onCerrar}>
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden />
          <span>Cargando detalle de la venta…</span>
        </div>
      )}
      {!isLoading && error && (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-tile bg-gold-soft px-4 py-6 text-center text-gold-ink ring-1 ring-gold-dark/20">
          <p className="text-sm font-medium">{error}</p>
          <Button variant="soft" onClick={recargar}>Reintentar</Button>
        </div>
      )}
      {!isLoading && !error && ticket && (
        <>
          <CabeceraDetalle ticket={ticket} />
          <FranjaNumeros cifras={cifrasDeVenta(ticket)} etiqueta="Cifras de la venta" />
          <LineasDetalle ticket={ticket} />
          <PagosDetalle ticket={ticket} />
          <p className="text-xs text-muted">
            Las ventas confirmadas no se editan. Solo las ventas del turno abierto pueden anularse; en turnos cerrados corresponde devolución.
          </p>
          <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
            <Button variant="ghost" onClick={props.onCerrar}>Cerrar</Button>
            {props.puedeAnularAhora && ticket.estado !== 'anulada' && (
              <Button variant="soft" icon={<Ban size={15} aria-hidden />} onClick={props.onAnular}>Anular venta</Button>
            )}
            <Button variant="primary" icon={<Printer size={15} aria-hidden />} onClick={props.onImprimir} autoFocus>
              Ver / imprimir ticket
            </Button>
          </div>
        </>
      )}
    </Hoja>
  );
}
