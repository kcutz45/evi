/**
 * TarjetaDocumento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un movimiento del historial: qué fue («Merma ME-000002»),
 *            cuándo, el motivo y cuánto entró o salió; al abrirlo, cada
 *            producto con su cantidad y de dónde a dónde se movió.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver cada movimiento.
 *            <details> se abre con teclado y lector de pantalla sin estado.
 *
 * DEPENDE DE: lib/movimientos.ts, lib/dates.ts, lib/routes.ts
 * USADO EN:   components/erp/inventario/historial/PantallaMovimientos.tsx
 * ---------------------------------------------------------------
 */
import { ArrowLeftRight, Boxes, ChevronDown, PackageCheck, ShoppingCart, SlidersHorizontal, Trash2, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { resumenDocumento, textoCantidad } from '@/lib/movimientos';
import { rutaKardex } from '@/lib/routes';
import type { ClaseMovimiento, DocumentoMovimiento, LineaMovimiento } from '@/types/movimientos';

const ICONO: Record<ClaseMovimiento, LucideIcon> = {
  compra: PackageCheck, venta: ShoppingCart, ajuste: SlidersHorizontal, merma: Trash2,
  traslado: ArrowLeftRight, inicial: Boxes, otro: Boxes,
};

function Linea({ l }: { l: LineaMovimiento }) {
  const signo = l.cambio > 0 ? '+' : l.cambio < 0 ? '−' : '';
  return (
    <li className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        {l.productoId
          ? <Link href={rutaKardex(l.productoId)} className="text-sm font-medium text-dark hover:text-primary">{l.producto}</Link>
          : <p className="text-sm font-medium text-dark">{l.producto}</p>}
        {l.sabor && <p className="text-xs text-muted">{l.sabor}</p>}
        <p className="text-xs text-muted">{l.de} → {l.a}</p>
      </div>
      <p className={cn('tabular flex-none text-sm font-semibold', l.cambio > 0 ? 'text-mint-dark' : l.cambio < 0 ? 'text-gold-ink' : 'text-muted')}>
        {signo}{textoCantidad(l.cantidad)} <span className="text-xs font-normal">{l.unidad}</span>
      </p>
    </li>
  );
}

export function TarjetaDocumento({ d }: { d: DocumentoMovimiento }) {
  const Icono = ICONO[d.clase];
  const n = d.lineas.length;
  return (
    <li className="rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 rounded-card p-3.5 hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-nowrap md:p-4 [&::-webkit-details-marker]:hidden">
          <span className="grid size-10 flex-none place-items-center rounded-tile bg-light text-muted" aria-hidden><Icono size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-dark md:text-base">{d.documento}</p>
            <p className="truncate text-xs text-muted">{diaDeMarcaGT(d.fecha)} · {horaGT(d.fecha)}{d.nota ? ` · ${d.nota}` : ''}</p>
          </div>
          <div className="order-last flex w-full items-baseline justify-between gap-2 pl-[3.25rem] sm:order-none sm:w-auto sm:flex-none sm:flex-col sm:items-end sm:gap-0 sm:pl-0 sm:text-right">
            <p className="tabular text-sm font-medium text-dark">{resumenDocumento(d)}</p>
            <p className="text-xs text-muted">{n === 1 ? '1 producto' : `${n} productos`}</p>
          </div>
          <ChevronDown size={17} className="flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="divide-y divide-line border-t border-line px-3.5 md:px-4">
          {d.lineas.map((l) => <Linea key={l.id} l={l} />)}
        </ul>
      </details>
    </li>
  );
}
