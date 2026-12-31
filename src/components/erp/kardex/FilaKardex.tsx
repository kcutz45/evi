/**
 * FilaKardex.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un movimiento del producto en un renglón corto (documento,
 *            a quién, cuánto entró o salió y con cuánto quedó) que se
 *            abre para ver el detalle: de dónde a dónde, lote, costo y,
 *            si es venta, el cliente, lo que llevó, el pago y su ticket.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) analizar cada
 *            movimiento sin llenar la pantalla y llegar al ticket de la
 *            venta. En PC va en columnas; en el celular se apila.
 *
 * DEPENDE DE: lib/lotes.ts, lib/formatCurrency.ts, types/kardex.ts
 * USADO EN:   components/erp/kardex/KardexProducto.tsx
 * ---------------------------------------------------------------
 */
import { enPlural } from '@/lib/catalogo';
import { ArrowRight, ChevronDown, ReceiptText } from 'lucide-react';
import type { ReactNode } from 'react';
import { useVeCostos } from '@/hooks/useVeCostos';
import { APP_TIME_ZONE } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreLote } from '@/lib/lotes';
import type { DetalleMovimiento, FilaKardex as Fila } from '@/types/kardex';

// Documento, a quién, cantidad, quedan y la flecha de abrir.
const COLUMNAS = 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_6rem_7rem_1.5rem]';

const FECHA = new Intl.DateTimeFormat('es-GT', {
  timeZone: APP_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

const PAGO: Record<'pendiente' | 'parcial' | 'pagada', string> = { pagada: 'Pagada', parcial: 'Pago parcial', pendiente: 'Pendiente de pago (crédito)' };

function Cantidad({ fila }: { fila: Fila }) {
  if (fila.traslado) return <span className="tabular whitespace-nowrap font-semibold text-muted">{fila.cantidad} movidas</span>;
  if (fila.entrada > 0) return <span className="tabular whitespace-nowrap font-semibold text-mint-dark">+{fila.entrada}</span>;
  if (fila.salida > 0) return <span className="tabular whitespace-nowrap font-semibold text-gold-dark">−{fila.salida}</span>;
  return <span className="tabular whitespace-nowrap font-semibold text-muted">{fila.cantidad}</span>;
}

// Quién: el cliente de la venta, el proveedor de la compra o el motivo.
function quien(fila: Fila): string {
  if (fila.detalle?.tipo === 'venta') return fila.detalle.cliente;
  if (fila.detalle?.tipo === 'compra') return fila.detalle.proveedor;
  return fila.nota ?? `${fila.de} → ${fila.a}`;
}

export function EncabezadoKardex() {
  return (
    <div className={cn(COLUMNAS, 'hidden gap-4 px-4 text-xs font-medium uppercase tracking-wide text-muted lg:grid')}>
      <span>Documento</span><span>Cliente, proveedor o motivo</span><span className="text-right">Cantidad</span>
      <span className="text-right">Quedan</span><span />
    </div>
  );
}

function Dato({ titulo, children, ancho }: { titulo: string; children: ReactNode; ancho?: boolean }) {
  return (
    <div className={cn('min-w-0', ancho && 'col-span-2 xl:col-span-1')}>
      <dt className="text-xs font-medium text-muted">{titulo}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function DetalleVenta({ d, onTicket }: { d: Extract<DetalleMovimiento, { tipo: 'venta' }>; onTicket: () => void }) {
  return (
    <>
      <Dato titulo="Detalle de este producto" ancho>{d.lineas.length ? d.lineas.join(' · ') : '—'}</Dato>
      <Dato titulo="Total de la venta"><span className="tabular font-semibold">{formatCurrency(d.total)}</span></Dato>
      <Dato titulo="Pago">{PAGO[d.pago]}</Dato>
      <div className="col-span-2 flex items-end xl:col-span-1">
        <button type="button" onClick={onTicket}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-primary ring-1 ring-line hover:bg-light lg:min-h-9">
          <ReceiptText size={16} aria-hidden /> Ver ticket {d.numero ?? ''}
        </button>
      </div>
    </>
  );
}

interface FilaKardexProps {
  fila: Fila;
  base: string;
  onTicket: (ventaId: string, numero: string | null) => void;
}

export function FilaKardex({ fila, base, onTicket }: FilaKardexProps) {
  const d = fila.detalle;
  const veCostos = useVeCostos();
  return (
    <li>
      <details className="group rounded-tile bg-surface ring-1 ring-line open:ring-primary/40">
        <summary className={cn(COLUMNAS, 'grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 lg:grid [&::-webkit-details-marker]:hidden')}>
          <span className="min-w-0">
            <span className="block font-semibold">{fila.documento}</span>
            <span className="block text-xs text-muted">{FECHA.format(new Date(fila.fecha))}</span>
          </span>
          <span className="order-3 col-span-2 min-w-0 truncate text-sm text-muted lg:order-none lg:col-span-1 lg:text-dark">{quien(fila)}</span>
          <span className="text-right"><Cantidad fila={fila} /></span>
          <span className="hidden text-right lg:block"><span className="tabular font-semibold">{fila.saldo}</span> <span className="text-xs text-muted">{enPlural(fila.saldo, base)}</span></span>
          <ChevronDown size={16} aria-hidden className="hidden text-muted transition-transform group-open:rotate-180 lg:block" />
        </summary>
        <dl className="grid grid-cols-2 gap-3 border-t border-line px-4 py-3 xl:grid-cols-4">
          <Dato titulo="De → a"><span className="inline-flex flex-wrap items-center gap-1">{fila.de} <ArrowRight size={12} aria-label="a" /> {fila.a}</span></Dato>
          <Dato titulo="Quedan">{fila.saldo} {enPlural(fila.saldo, base)}</Dato>
          {veCostos && <Dato titulo={`Costo por ${base}`}>{fila.costo > 0 ? formatCurrency(fila.costo) : '—'}</Dato>}
          <Dato titulo="Lote">{fila.lote ? nombreLote(fila.lote) : 'Sin lote'}</Dato>
          {fila.nota && <Dato titulo="Motivo" ancho>{fila.nota}</Dato>}
          {d?.tipo === 'venta' && <DetalleVenta d={d} onTicket={() => onTicket(d.ventaId, d.numero)} />}
          {d?.tipo === 'compra' && <Dato titulo="Proveedor">{d.proveedor}</Dato>}
        </dl>
      </details>
    </li>
  );
}
