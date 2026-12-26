/**
 * FilaInicial.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una línea del inventario inicial: producto, presentación
 *            (unidad, caja…), cuántas, cuánto costó cada una y, si el
 *            producto vence, lote y fecha.
 *
 * POR QUÉ EXISTE: En la tienda se cuenta por caja y se sabe el costo de
 *            la caja; lib/inventarioInicial.ts lo pasa a unidad base y
 *            dice lo que conviene revisar antes de confirmar.
 *
 * USADO EN:   components/erp/inventario/InventarioInicial.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { X } from 'lucide-react';
import { formatCurrency } from '@/lib/formatCurrency';
import { costoPorBase, subtotalLinea } from '@/lib/inventarioInicial';
import type { Producto } from '@/types/catalogo';
import type { LineaInicial } from '@/types/inventario';
import { CampoSabor } from '../compras/recepcion/SelectorSabor';
import { CAMPO, Campo } from './CampoFila';

interface FilaInicialProps {
  linea: LineaInicial;
  producto: Producto;
  falta: string | null;
  // Avisos que no bloquean (ya hay existencia, repetido, costo ≥ precio).
  avisos: string[];
  onCambiar: (cambio: Partial<LineaInicial>) => void;
  onQuitar: () => void;
}

export function FilaInicial({ linea, producto, falta, avisos, onCambiar, onQuitar }: FilaInicialProps) {
  const pres = producto.presentaciones.find((p) => p.id === linea.presentacionId);
  return (
    <li className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{producto.nombre}</p>
        <button type="button" onClick={onQuitar} aria-label={`Quitar ${producto.nombre}`}
          className="grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-line hover:text-dark lg:size-9"><X size={18} aria-hidden /></button>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Campo etiqueta="Presentación">
          <select value={linea.presentacionId} onChange={(e) => onCambiar({ presentacionId: e.target.value })} className={CAMPO}>
            {producto.presentaciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.factor > 1 ? ` (${p.factor})` : ''}</option>)}
          </select>
        </Campo>
        <CampoSabor producto={producto} valor={linea.varianteId} onCambiar={(varianteId) => onCambiar({ varianteId })} />
        <Campo etiqueta="Cuántas hay">
          <input inputMode="decimal" value={linea.cantidad} onChange={(e) => onCambiar({ cantidad: e.target.value })} placeholder="0" className={CAMPO} />
        </Campo>
        <Campo etiqueta={`Costo por ${pres?.nombre.toLowerCase() ?? 'unidad'}`}>
          <input inputMode="decimal" value={linea.costo} onChange={(e) => onCambiar({ costo: e.target.value })} placeholder="Q0.00" className={CAMPO} />
          {costoPorBase(linea, producto) && <span className="text-xs font-medium text-muted">{costoPorBase(linea, producto)}</span>}
        </Campo>
        <div className="flex flex-col justify-end gap-1 text-right">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Subtotal</span>
          <span className="tabular whitespace-nowrap flex h-11 items-center justify-end text-lg font-semibold">{formatCurrency(subtotalLinea(linea))}</span>
        </div>
        {producto.vence && (
          <>
            <Campo etiqueta="Lote"><input value={linea.lote} onChange={(e) => onCambiar({ lote: e.target.value })} placeholder="Ej. L2412" className={CAMPO} /></Campo>
            <Campo etiqueta="Vence"><input type="date" value={linea.vence} onChange={(e) => onCambiar({ vence: e.target.value })} className={CAMPO} /></Campo>
          </>
        )}
      </div>
      {avisos.map((a) => <p key={a} className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">{a}</p>)}
      {falta && <p className="text-xs font-medium text-gold-dark">{falta}</p>}
    </li>
  );
}
