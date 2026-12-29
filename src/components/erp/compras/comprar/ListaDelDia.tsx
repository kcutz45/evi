/**
 * ListaDelDia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que quedó por cotizar, con el costo que dio cada proveedor, para agregarlo al ticket.
 *
 * POR QUÉ EXISTE: Quien compra pregunta en varios puntos y no debe olvidar lo que falta (dueño, 28-dic-2026).
 *
 * DEPENDE DE: hooks/useCotizar.ts, lib/costosCompra.ts
 * USADO EN:   components/erp/compras/comprar/PasoPuntoCompra.tsx
 * ---------------------------------------------------------------
 */

import { Plus, Trash2 } from 'lucide-react';
import type { Cotizar } from '@/hooks/useCotizar';
import type { PreciosProveedores } from '@/hooks/usePreciosProveedores';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { compararCosto } from '@/lib/costosCompra';
import type { PorCotizar } from '@/lib/cotizar';
import { fechaCorta, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreConSabor } from '@/lib/sabores';

interface ListaDelDiaProps {
  cotizar: Cotizar;
  precios: PreciosProveedores;
  proveedorId: string;
}

function Costos({ x, precios, proveedorId }: { x: PorCotizar } & Omit<ListaDelDiaProps, 'cotizar'>) {
  const { costos } = x.cotizacion;
  if (costos.length > 0) {
    return (
      <ul className="tabular flex flex-wrap gap-x-3 text-xs text-muted">
        {costos.map((c, i) => <li key={c.proveedorId} className={cn(i === 0 && 'font-semibold text-dark')}>{i === 0 && costos.length > 1 && 'Menor costo: '}{c.proveedor} {formatCurrency(c.costo)}</li>)}
      </ul>
    );
  }
  const antes = x.presentacion && compararCosto(precios.get(x.producto.id) ?? [], proveedorId, x.presentacion.factor, null);
  return antes ? <p className="tabular text-xs text-muted">Último costo {formatCurrency(antes.ultimo)}{antes.ultimoDeOtro && ` (${antes.ultimoDeOtro})`}</p> : null;
}

export function ListaDelDia({ cotizar, precios, proveedorId }: ListaDelDiaProps) {
  if (cotizar.lista.length === 0) return null;
  const hoy = hoyGT();
  return (
    <section aria-label="Lista del día" className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <h2 className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3 text-sm font-semibold text-dark">Lista del día <span className="text-xs font-normal text-muted">{cotizar.lista.length} por cotizar</span></h2>
      <ul className="divide-y divide-line">
        {cotizar.lista.map((x) => {
          const { cotizacion: c, producto, presentacion } = x;
          const nombre = nombreConSabor(producto, c.varianteId);
          return (
            <li key={c.id} className="flex items-center gap-1 py-2 pl-4 pr-2">
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium text-dark">{nombre}</p>
                <p className="tabular text-xs text-muted">{presentacion && `${c.cantidad} × ${nombrePresentable(presentacion.nombre)}`}{c.desde !== hoy && ` · desde ${fechaCorta(c.desde, hoy)}`}</p>
                <Costos x={x} precios={precios} proveedorId={proveedorId} />
              </div>
              <button type="button" onClick={() => cotizar.agregar(x)} aria-label={`Agregar ${nombre} al ticket`}
                className="inline-flex min-h-11 flex-none items-center gap-1 rounded-tile px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-9"><Plus size={16} aria-hidden /> Agregar</button>
              <button type="button" onClick={() => cotizar.quitar(x)} disabled={cotizar.enviando} aria-label={`Quitar ${nombre} de la lista del día`}
                className="grid size-11 flex-none place-items-center rounded-full text-muted hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:size-9"><Trash2 size={15} aria-hidden /></button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
