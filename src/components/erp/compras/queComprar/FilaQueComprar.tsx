/**
 * FilaQueComprar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto de «Qué comprar»: cuánto hay contra el mínimo,
 *            cuánto ya viene en camino, y cuántas presentaciones pedir
 *            (con la casilla para llevarlo o no al pedido).
 *
 * POR QUÉ EXISTE: En la tienda se decide renglón por renglón. La cantidad
 *            ya viene sugerida en la presentación más grande (fardo, caja).
 *
 * DEPENDE DE: lib/queComprar.ts, lib/inventario.ts, lib/panelHoy.ts, lib/cn.ts
 * USADO EN:   components/erp/compras/queComprar/ListaQueComprar.tsx
 * ---------------------------------------------------------------
 */
import { Check, Truck } from 'lucide-react';
import { cn } from '@/lib/cn';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { cantidadConUnidad } from '@/lib/panelHoy';
import type { PorComprar } from '@/lib/queComprar';

interface FilaQueComprarProps {
  x: PorComprar;
  cantidad: string;
  marcado: boolean;
  onCantidad: (texto: string) => void;
  onAlternar: () => void;
}

export function FilaQueComprar({ x, cantidad, marcado, onCantidad, onAlternar }: FilaQueComprarProps) {
  const base = nombreBase(x.producto).toLowerCase();
  const id = `pedir-${x.producto.id}`;
  return (
    <li className={cn('flex flex-col gap-3 rounded-card bg-surface p-3.5 ring-1 transition-colors sm:flex-row sm:items-center md:p-4',
      marcado ? 'ring-primary/40' : 'ring-line')}>
      <button type="button" role="checkbox" aria-checked={marcado} aria-label={`Llevar ${x.producto.nombre} al pedido`}
        onClick={onAlternar} disabled={!cantidad}
        className="flex min-w-0 flex-1 items-start gap-3 text-left disabled:cursor-default">
        <span className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-md ring-1',
          marcado ? 'bg-primary text-white ring-primary' : 'bg-surface ring-line')}>
          {marcado && <Check size={15} strokeWidth={3} aria-hidden />}
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-dark md:text-base">{x.producto.nombre}</span>
          <span className="block text-xs font-normal text-muted">
            {x.existencia > 0 ? `Hay ${enPresentaciones(x.existencia, x.producto)}` : 'Agotado'} · mínimo {cantidadConUnidad(x.minimo, base)}
          </span>
          {x.enCamino > 0 && (
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary-dark">
              <Truck size={12} aria-hidden /> Vienen {enPresentaciones(x.enCamino, x.producto)} en ruta
            </span>
          )}
        </span>
      </button>
      {x.presentacion ? (
        <label htmlFor={id} className="flex items-center gap-2 self-end sm:self-auto">
          <span className="sr-only">Cuántas pedir</span>
          <input id={id} inputMode="numeric" value={cantidad} onChange={(e) => onCantidad(e.target.value)} placeholder="0"
            className="h-11 w-20 rounded-tile bg-light px-3 text-right text-base font-semibold tabular-nums text-dark ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-primary lg:h-10" />
          <span className="w-24 truncate text-sm text-muted">{x.presentacion.nombre}</span>
        </label>
      ) : (
        <span className="text-xs text-muted">Sin presentación para pedir</span>
      )}
    </li>
  );
}
