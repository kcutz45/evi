/**
 * CobroListo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla final tras confirmar un cobro en /vender: muestra
 *            comprobante alineado a la izquierda por prioridad (vuelto en
 *            menta, total, cliente y formas de pago), botones «Imprimir
 *            ticket» (80 mm) y «Nueva venta».
 *
 * POR QUÉ EXISTE: Separa el comprobante final de HojaCobro para mantener
 *            el modal legible y por debajo de 200 líneas, montando
 *            ZonaTicket80mm con el snapshot inmutable de la venta.
 *
 * DEPENDE DE: Button, MontoGrande, Ticket80mm, lib/clientesVenta.ts,
 *             lib/formasPago.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/HojaCobro.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MontoGrande } from '@/components/ui/MontoGrande';
import type { VentaHecha } from '@/hooks/useCobroVenta';
import { etiquetaCliente } from '@/lib/clientesVenta';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import type { DatosTicket80mm } from '@/lib/ticketImpresion';
import type { ClienteVenta } from '@/types/ventas';
import { ZonaTicket80mm } from './Ticket80mm';

interface CobroListoProps {
  venta: VentaHecha;
  vuelto: number;
  cliente: ClienteVenta | null;
  ticket: DatosTicket80mm;
  // Al fiado: lo que quedó en la cuenta del cliente (no se cobró).
  fiado?: number;
  onTerminar: () => void;
}

function DetalleCobro({ venta, cliente, fiado }: { venta: VentaHecha; cliente: ClienteVenta | null; fiado?: number }) {
  return (
    <dl className="divide-y divide-line rounded-tile bg-light px-3.5 py-1 text-sm ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-3 py-2.5">
        <dt className="text-xs font-medium text-muted">{fiado === undefined ? 'Total cobrado' : 'Total de la venta'}</dt>
        <dd className="tabular text-lg font-semibold text-dark">{formatCurrency(venta.total)}</dd>
      </div>
      {fiado !== undefined && (
        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-xs font-medium text-muted">Queda a crédito (en su cuenta)</dt>
          <dd className="tabular text-sm font-semibold text-gold-ink">{formatCurrency(fiado)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-3 py-2">
        <dt className="text-xs font-medium text-muted">Cliente</dt>
        <dd className="truncate text-right text-xs font-medium text-dark">{etiquetaCliente(cliente)}</dd>
      </div>
      {venta.pagos.map((p, i) => (
        <div key={`${p.method}-${i}`} className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-xs font-medium text-muted">{nombreFormaPago(p.method)}{p.reference ? ` · Ref. ${p.reference}` : ''}</dt>
          <dd className="tabular text-xs font-semibold text-dark">{formatCurrency(p.amount)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CobroListo({ venta, vuelto, cliente, ticket, fiado, onTerminar }: CobroListoProps) {
  return (
    <div className="flex flex-col gap-4 text-left">
      <ZonaTicket80mm ticket={ticket} />
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-dark">
          <CheckCircle2 size={18} strokeWidth={2} aria-hidden /> Venta confirmada
        </span>
        <span className="tabular rounded-tile bg-light px-2.5 py-1 text-xs font-medium text-muted ring-1 ring-line">
          {venta.numero ?? 'Guardada'}
        </span>
      </div>
      {vuelto > 0 && (
        <div className="rounded-card bg-mint-soft px-4 py-3.5 text-mint-dark ring-1 ring-mint-dark/20">
          <p className="text-xs font-medium uppercase tracking-wider opacity-85">Vuelto a entregar</p>
          <MontoGrande monto={vuelto} className="mt-1 text-4xl" />
        </div>
      )}
      <DetalleCobro venta={venta} cliente={cliente} fiado={fiado} />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button variant="soft" size="lg" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>
          Imprimir ticket
        </Button>
        <Button variant="primary" size="lg" onClick={onTerminar} autoFocus>Nueva venta</Button>
      </div>
    </div>
  );
}
