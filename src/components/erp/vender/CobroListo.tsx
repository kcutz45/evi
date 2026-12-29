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
 * USADO EN:   components/erp/vender/HojaCobro.tsx, HojaFiado.tsx, HojaDespues.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { CheckCircle2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { cn } from '@/lib/cn';
import { etiquetaCliente } from '@/lib/clientesVenta';
import { nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import type { DatosTicket80mm } from '@/lib/ticketImpresion';
import type { ClienteVenta, VentaHecha } from '@/types/ventas';
import { LineaImpresion } from '../impresion/LineaImpresion';
import { ZonaTicket80mm } from './Ticket80mm';

interface CobroListoProps {
  venta: VentaHecha;
  vuelto: number;
  cliente: ClienteVenta | null;
  ticket: DatosTicket80mm;
  // Al fiado: lo que quedó en la cuenta del cliente (no se cobró).
  fiado?: number;
  // Entregada sin cobrar: lo que falta recibir.
  porRecaudar?: number;
  onTerminar: () => void;
  // Lo que sigue: «Nueva venta» o, desde Pedidos, «Listo».
  seguir?: string;
}

function Fila({ texto, monto, atencion = false }: { texto: string; monto: number; atencion?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-xs font-medium text-muted">{texto}</dt>
      <dd className={cn('font-semibold', atencion ? 'text-sm text-gold-ink' : 'text-xs text-dark')}><CifraTabla monto={monto} /></dd>
    </div>
  );
}

function DetalleCobro({ venta, cliente, fiado, porRecaudar }: Pick<CobroListoProps, 'venta' | 'cliente' | 'fiado' | 'porRecaudar'>) {
  const cobrada = fiado === undefined && porRecaudar === undefined && !venta.anticipo;
  return (
    <dl className="divide-y divide-line border-y border-line text-sm">
      <div className="flex items-baseline justify-between gap-3 py-2.5">
        <dt className="text-xs font-medium text-muted">{cobrada ? 'Total cobrado' : 'Total de la venta'}</dt>
        <dd className="tabular text-lg font-semibold text-dark">{formatCurrency(venta.total)}</dd>
      </div>
      {(venta.anticipo ?? 0) > 0 && <Fila texto="Anticipo" monto={venta.anticipo ?? 0} />}
      {fiado !== undefined && <Fila atencion texto="Queda a crédito (en su cuenta)" monto={fiado} />}
      {porRecaudar !== undefined && <Fila atencion texto="Por recaudar" monto={porRecaudar} />}
      <div className="flex items-baseline justify-between gap-3 py-2">
        <dt className="text-xs font-medium text-muted">Cliente</dt>
        <dd className="truncate text-right text-xs font-medium text-dark">{etiquetaCliente(cliente)}</dd>
      </div>
      {venta.pagos.map((p, i) => (
        <Fila key={`${p.method}-${i}`} texto={`${nombreFormaPago(p.method)}${p.reference ? ` · Ref. ${p.reference}` : ''}`} monto={p.amount} />
      ))}
    </dl>
  );
}

export function CobroListo({ venta, vuelto, cliente, ticket, fiado, porRecaudar, onTerminar, seguir = 'Nueva venta' }: CobroListoProps) {
  return (
    <div className="flex flex-col gap-4 text-left">
      <ZonaTicket80mm ticket={ticket} />
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-dark">
          <CheckCircle2 size={18} strokeWidth={2} aria-hidden /> Venta confirmada
        </span>
        <span className="tabular text-xs font-medium text-muted">
          {venta.numero ?? 'Guardada'}
        </span>
      </div>
      {vuelto > 0 && (
        <div className="text-mint-dark">
          <p className="text-sm font-medium">Vuelto a entregar</p>
          <MontoGrande monto={vuelto} className="mt-1 text-4xl" />
        </div>
      )}
      <DetalleCobro venta={venta} cliente={cliente} fiado={fiado} porRecaudar={porRecaudar} />
      {porRecaudar !== undefined && <p className="text-sm text-muted">Cuando le paguen, cóbrelo en Caja, en «Por recaudar».</p>}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button variant="soft" size="lg" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>
          Imprimir ticket
        </Button>
        <Button variant="primary" size="lg" onClick={onTerminar} autoFocus>{seguir}</Button>
      </div>
      <LineaImpresion />
    </div>
  );
}
