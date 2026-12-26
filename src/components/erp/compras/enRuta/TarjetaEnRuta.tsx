/**
 * TarjetaEnRuta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta de una compra o pedido «En ruta» (Punto 69):
 *            proveedor, número, origen (pedido / compra directa), destino,
 *            fechas, total, estado de pago, etapas y detalle desplegable.
 *
 * POR QUÉ EXISTE: Permite controlar en un vistazo qué mercadería viene
 *            en tránsito, su estado financiero y sus productos antes de
 *            presionar «Recibir».
 *
 * DEPENDE DE: lib/cn.ts, lib/comprasEnRuta.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/enRuta/PantallaEnRuta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, ChevronDown, PackageCheck } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import {
  esAtrasadaRuta,
  etiquetaLlegadaRuta,
  ETAPAS_RUTA,
  type CompraEnRuta,
  type EstadoPagoEnRuta,
} from '@/lib/comprasEnRuta';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';

interface TarjetaEnRutaProps {
  compra: CompraEnRuta;
  hoy: string;
  // null: el rol no recibe mercadería y no ve los botones.
  onRecibir: ((id: string, distinto: boolean) => void) | null;
}

const PAGO_TEXTO: Record<EstadoPagoEnRuta, { label: string; tone: 'mint' | 'gold' | 'neutral' }> = {
  pagada: { label: 'Pagada', tone: 'mint' },
  credito: { label: 'A crédito', tone: 'gold' },
  pendiente_documento: { label: 'Pendiente de documento', tone: 'neutral' },
};

function EtapasSeguimiento({ actual, tarde }: { actual: number; tarde: boolean }) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-1.5" aria-label={`Etapa: ${ETAPAS_RUTA[actual]}`}>
      {ETAPAS_RUTA.map((texto, i) => (
        <li key={texto} className="flex flex-col gap-1" aria-current={i === actual ? 'step' : undefined}>
          <span className={cn('h-1.5 rounded-full', i < actual ? 'bg-mint' : i === actual ? (tarde ? 'bg-gold' : 'bg-primary') : 'bg-track')} />
          <span className={cn('flex items-center gap-1 text-xs leading-tight', i === actual ? 'font-semibold text-dark' : 'text-muted')}>
            {i < actual && <Check size={12} className="shrink-0 text-mint-dark" aria-hidden />}
            {texto}
          </span>
        </li>
      ))}
    </ol>
  );
}

function DetalleProductos({ compra }: { compra: CompraEnRuta }) {
  return (
    <ul className="divide-y divide-line rounded-tile bg-light px-3 py-1 ring-1 ring-line">
      {compra.productos.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-xs">
          <div className="min-w-0">
            <p className="truncate font-medium text-dark">
              {p.nombre}{p.bonificacion && <span className="ml-1.5 text-mint-dark">· Bonificación</span>}
            </p>
            <p className="text-muted">
              {p.cantidadPedida} {p.presentacion.toLowerCase()}
              {p.cantidadRecibida > 0 ? ` (${p.cantidadRecibida} recibidas)` : ''}
            </p>
          </div>
          <span className="tabular shrink-0 whitespace-nowrap font-semibold text-dark">
            {p.bonificacion ? 'Q0.00' : formatCurrency(p.cantidadPedida * p.costoUnitario)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function CabeceraTarjeta({ compra, hoy, tarde }: { compra: CompraEnRuta; hoy: string; tarde: boolean }) {
  const pago = PAGO_TEXTO[compra.estadoPago];
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-dark">{compra.proveedor}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
            <span className="font-mono text-dark">{compra.numero}</span>
            <span>· {compra.origen === 'pedido' ? 'Desde pedido' : 'Compra directa en ruta'}</span>
            {compra.destinoNombre && <span>· Hacia <strong className="font-medium text-dark">{compra.destinoNombre}</strong></span>}
          </p>
        </div>
        <div className="flex flex-none flex-col items-end gap-1">
          <span className="tabular whitespace-nowrap text-base font-semibold text-dark">{formatCurrency(compra.total)}</span>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', tarde ? 'bg-gold-soft text-gold-ink' : 'bg-primary-soft text-primary')}>
            {etiquetaLlegadaRuta(compra.fechaEsperada, hoy)}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{compra.origen === 'pedido' ? 'Pedido' : 'Comprado'}: {fechaCorta(compra.fechaCompra, hoy)} · Esperado: {fechaCorta(compra.fechaEsperada, hoy)}</span>
        <Badge tone={pago.tone}>{pago.label}</Badge>
      </div>
    </>
  );
}

export function TarjetaEnRuta({ compra, hoy, onRecibir }: TarjetaEnRutaProps) {
  const [abierta, setAbierta] = useState(false);
  const tarde = esAtrasadaRuta(compra, hoy);

  return (
    <li className={cn('flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-card bg-surface p-3.5 shadow-card ring-1', tarde ? 'ring-gold' : 'ring-line')}>
      <CabeceraTarjeta compra={compra} hoy={hoy} tarde={tarde} />
      <EtapasSeguimiento actual={compra.etapa} tarde={tarde} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <button type="button" aria-expanded={abierta} onClick={() => setAbierta((v) => !v)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-light px-3 text-xs font-semibold text-dark ring-1 ring-line transition-colors hover:bg-track lg:h-9 lg:min-h-0">
          <span>{compra.productos.length} producto{compra.productos.length === 1 ? '' : 's'}</span>
          <ChevronDown size={15} className={cn('transition-transform', abierta && 'rotate-180')} aria-hidden />
        </button>
        {onRecibir && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onRecibir(compra.id, true)}
              className="inline-flex min-h-11 items-center justify-center rounded-tile bg-surface px-3.5 text-sm font-semibold text-dark ring-1 ring-line transition-colors hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:min-h-0">
              Llegó distinto
            </button>
            <button type="button" onClick={() => onRecibir(compra.id, false)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-mint px-4 text-sm font-semibold text-mint-ink transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-10 lg:min-h-0">
              <PackageCheck size={16} aria-hidden /> Llegó todo
            </button>
          </div>
        )}
      </div>
      {abierta && <DetalleProductos compra={compra} />}
    </li>
  );
}
