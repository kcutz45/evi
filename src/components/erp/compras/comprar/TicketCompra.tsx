/**
 * TicketCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El ticket como resumen: sugerencias, productos, efectivo disponible, total y seguir. Se edita en ProductosCompra.
 *
 * POR QUÉ EXISTE: Comprar se usa como el punto de venta (dueño, 28-dic-2026): lo que lleva y su total siempre a la vista.
 *
 * DEPENDE DE: RenglonResumen, AdelantoSugerencias, CifraTabla
 * USADO EN:   components/erp/compras/comprar/PasoPuntoCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, ShoppingCart } from 'lucide-react';
import type { SugeridosDeCompra } from '@/hooks/useSugeridosCompra';
import { agruparPorProducto } from '@/lib/carritoCompra';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Producto } from '@/types/catalogo';
import { CifraTabla } from '../../CifraTabla';
import { AdelantoSugerencias } from './AdelantoSugerencias';
import { BotonDespues, type GuardarDespues } from './BotonDespues';
import { FaltaTicket } from './FaltaTicket';
import type { FormaTicket } from './LineaTicketCompra';
import { RenglonResumen } from './RenglonResumen';

// Lo que hay en la caja de donde saldría el pago; solo para quien puede ver saldos.
export interface EfectivoDisponible { cuenta: string; saldo: number }

export interface TicketCompraProps {
  forma: FormaTicket;
  productos: Producto[];
  efectivo?: EfectivoDisponible | null;
  textoSeguir: string;
  // Solo en pedido: dejarlo a medias.
  despues?: GuardarDespues;
  onSeguir: () => void;
  // En la hoja del teléfono: se cierra para ir al producto que falta completar.
  onIr?: () => void;
}

function Efectivo({ efectivo, total }: { efectivo: EfectivoDisponible; total: number }) {
  // Una caja en negativo no tiene nada que aportar: falta el total, no el total más ese saldo.
  const queda = Math.max(efectivo.saldo, 0) - total;
  return (
    <dl className="flex flex-col gap-1 text-xs text-muted">
      <div className="flex items-baseline justify-between gap-3"><dt className="min-w-0 break-words">Efectivo en {efectivo.cuenta}</dt><dd className="flex-none"><CifraTabla monto={efectivo.saldo} /></dd></div>
      {total > 0 && <div className={cn('flex items-baseline justify-between gap-3', queda < 0 && 'font-medium text-dark')}>
        <dt>{queda < 0 ? 'Faltante para pago en efectivo' : 'Saldo después de la compra'}</dt>
        <dd className="flex-none"><CifraTabla monto={Math.abs(queda)} /></dd>
      </div>}
    </dl>
  );
}

function Vacio() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center text-muted">
      <ShoppingCart size={24} aria-hidden />
      <p className="text-sm">Sin productos.</p>
    </div>
  );
}

/** Los renglones y el pie; el marco lo pone la columna (PC) o la hoja (celular). */
export function ContenidoTicket({ forma, productos, efectivo, textoSeguir, despues, onSeguir, onIr }: TicketCompraProps) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  return (
    <>
      {forma.lineas.length === 0 ? <Vacio /> : (
        <ul aria-label="Productos de la compra" className="flex flex-col divide-y divide-line border-y border-line lg:-mr-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
          {forma.lineas.map((l) => <RenglonResumen key={l.clave} l={l} porId={porId} />)}
        </ul>
      )}
      {/* En la hoja tapa también su margen de abajo, para que no asome un renglón. */}
      <div className="sticky -bottom-6 z-10 -mx-1 -mb-6 flex flex-none flex-col gap-3 bg-surface px-1 pb-6 pt-3 lg:static lg:mx-0 lg:mb-0 lg:px-0 lg:pb-0 lg:pt-1">
        {efectivo && <Efectivo efectivo={efectivo} total={forma.total} />}
        <p className="flex items-baseline justify-between gap-3"><span className="font-semibold">Total</span><span className="tabular text-2xl font-semibold tracking-tight">{formatCurrency(forma.total)}</span></p>
        <FaltaTicket forma={forma} productos={productos} onIr={onIr} />
        <button type="button" onClick={onSeguir}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-tile bg-primary px-5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
          {textoSeguir} <ArrowRight size={16} aria-hidden />
        </button>
        {despues && <BotonDespues despues={despues} />}
      </div>
    </>
  );
}

export function TicketCompra({ titulo, sugeridos, ...p }: TicketCompraProps & { titulo: string; sugeridos: SugeridosDeCompra }) {
  const n = agruparPorProducto(p.forma.lineas).length;
  return (
    <aside aria-label={titulo} className="hidden flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-8.5rem)] lg:min-h-[24rem]">
      <h2 className="flex items-baseline justify-between gap-2 text-base font-semibold tracking-tight text-dark">{titulo}<span className="text-xs font-normal text-muted">{n} {n === 1 ? 'producto' : 'productos'}</span></h2>
      <AdelantoSugerencias sugeridos={sugeridos} productos={p.productos} />
      <ContenidoTicket {...p} />
    </aside>
  );
}
