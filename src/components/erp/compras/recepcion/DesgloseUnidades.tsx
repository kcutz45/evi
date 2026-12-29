/**
 * DesgloseUnidades.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Debajo del producto abierto, cuántas unidades entran:
 *            «100 fardos × 6 = 600 unidades», cada bonificación con su
 *            cuenta y el total por producto («612 unidades»).
 *
 * POR QUÉ EXISTE: Se escribe por fardo, pero en la bodega se cuentan
 *            unidades. Pedido del usuario (diciembre 2026): verlo sin
 *            hacer la cuenta. Solo pinta.
 *
 * DEPENDE DE: lib/unidadesRecepcion.ts
 * USADO EN:   components/erp/compras/recepcion/FilaRecepcion.tsx
 * ---------------------------------------------------------------
 */
import { Gift, Package } from 'lucide-react';
import { cn } from '@/lib/cn';
import { enPlural } from '@/lib/catalogo';
import { textoUnidades, totalesPorProducto, type ParteUnidades } from '@/lib/unidadesRecepcion';
import { useAlPedir } from './modoLineas';

function Renglon({ x, otroProducto }: { x: ParteUnidades; otroProducto: boolean }) {
  const Icon = x.bonificacion ? Gift : Package;
  const cuenta = x.factor === 1 ? '' : ` × ${x.factor}`;
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className={cn('inline-flex min-w-0 items-center gap-1.5', x.bonificacion && 'text-mint-dark')}>
        <Icon size={14} className="flex-none" aria-hidden />
        <span className="truncate">
          {x.bonificacion ? '+ ' : ''}{x.cantidad.toLocaleString('es-GT')} {enPlural(x.cantidad, x.presentacion)}{cuenta}
          {otroProducto && ` de ${x.producto}`}{x.bonificacion && ' (bonificación)'}
        </span>
      </span>
      <span className="tabular whitespace-nowrap flex-none font-semibold">= {textoUnidades(x.unidades, x.base)}</span>
    </li>
  );
}

export function DesgloseUnidades({ partes, productoId }: { partes: ParteUnidades[]; productoId: string }) {
  const pedir = useAlPedir();
  if (partes.length === 0) return null;
  const totales = totalesPorProducto(partes);
  return (
    <section aria-label="Unidades que entran" className="flex flex-col gap-1.5 rounded-tile bg-primary-soft px-3 py-2.5 text-sm font-medium">
      <p className="text-xs font-medium uppercase tracking-wide text-primary">{pedir ? 'Total a pedir' : 'Total a recibir'}</p>
      <ul className="flex flex-col gap-1">
        {partes.map((x, i) => <Renglon key={`${x.productoId}-${i}`} x={x} otroProducto={x.productoId !== productoId} />)}
      </ul>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-primary/20 pt-1.5">
        <span>Total</span>
        <span className="text-base font-semibold text-primary">
          {totales.map((t) => `${textoUnidades(t.unidades, t.base)}${totales.length > 1 ? ` de ${t.producto}` : ''}`).join(' · ')}
        </span>
      </p>
    </section>
  );
}
