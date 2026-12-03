/**
 * BonificacionesLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Debajo de un producto pagado, lo que vino de bonificación
 *            por él: el mismo producto u otro, en qué presentación y
 *            cuántas. Entra al inventario a Q0.
 *
 * POR QUÉ EXISTE: "Por 100 fardos de Coca Jumbo me mandaron 2 bandejas
 *            de Coca desechable": se paga lo de arriba y lo de abajo solo
 *            se recibe. Queda colgado de la línea para saber por qué vino.
 *
 * USADO EN:   components/erp/compras/recepcion/FilaRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Gift, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { llevaExistencia } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion } from '@/types/compras';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { CAMPO } from '../../inventario/CampoFila';
import { BOTON_CHIP, CamposLote } from './CamposLote';

interface BonificacionesLineaProps {
  linea: LineaRecepcion;
  producto: Producto;
  productos: Producto[];
  onAgregar: (p: Producto, presentacionId?: string) => void;
  onCambiar: (claveB: string, cambio: Partial<Bonificacion>) => void;
  onQuitar: (claveB: string) => void;
}

function FilaBonificacion({ b, producto, onCambiar, onQuitar }: { b: Bonificacion; producto: Producto; onCambiar: (c: Partial<Bonificacion>) => void; onQuitar: () => void }) {
  return (
    <li className="flex flex-col gap-2 border-t border-line pt-2 first:border-0 first:pt-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_6rem_auto]">
        <p className="col-span-2 flex min-w-0 items-center gap-2 text-sm font-extrabold sm:col-span-1">
          <Gift size={16} className="flex-none text-mint-dark" aria-hidden /> <span className="truncate">{producto.nombre}</span>
        </p>
        <select value={b.presentacionId} onChange={(e) => onCambiar({ presentacionId: e.target.value })} aria-label="Presentación de la bonificación" className={CAMPO}>
          {producto.presentaciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.factor > 1 ? ` (${p.factor})` : ''}</option>)}
        </select>
        <input inputMode="decimal" value={b.cantidad} onChange={(e) => onCambiar({ cantidad: e.target.value })} placeholder="Cuántas" aria-label="Cuántas vinieron de bonificación" className={CAMPO} />
        <button type="button" onClick={onQuitar} aria-label={`Quitar bonificación de ${producto.nombre}`}
          className="grid h-9 w-9 place-items-center rounded-tile text-muted hover:bg-surface hover:text-dark"><X size={16} aria-hidden /></button>
      </div>
      {producto.vence && <CamposLote lote={b.lote} vence={b.vence} onCambiar={onCambiar} />}
    </li>
  );
}

function Agregar({ producto, productos, onAgregar, onListo }: Pick<BonificacionesLineaProps, 'producto' | 'productos' | 'onAgregar'> & { onListo: () => void }) {
  const elegir = (p: Producto, presentacionId?: string) => { onAgregar(p, presentacionId); onListo(); };
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <BuscadorProducto productos={productos.filter(llevaExistencia)} onElegir={elegir} placeholder="¿Qué vino de bonificación? Buscá el producto" autoFocus />
      </div>
      <button type="button" onClick={() => elegir(producto)} className="h-12 rounded-tile bg-surface px-3 text-sm font-extrabold ring-1 ring-line hover:ring-dark">
        Lo mismo ({producto.nombre})
      </button>
      <button type="button" onClick={onListo} className="h-12 rounded-tile px-3 text-sm font-bold text-muted hover:text-dark">Cancelar</button>
    </div>
  );
}

export function BonificacionesLinea(props: BonificacionesLineaProps) {
  const [buscando, setBuscando] = useState(false);
  const porId = new Map(props.productos.map((p) => [p.id, p]));
  const hay = props.linea.bonificaciones.length > 0;
  if (!hay && !buscando) {
    return (
      <button type="button" onClick={() => setBuscando(true)} className={cn(BOTON_CHIP, 'bg-mint-soft text-mint-dark ring-mint/40 hover:ring-mint-dark')}>
        <Gift size={14} aria-hidden /> Agregar bonificación
      </button>
    );
  }
  return (
    <div className="flex basis-full flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <p className="text-[11px] font-black uppercase tracking-wide text-mint-dark">Vino de bonificación · sin costo</p>
      {hay && (
        <ul className="flex flex-col gap-2">
          {props.linea.bonificaciones.map((b) => {
            const producto = porId.get(b.productoId);
            return producto && <FilaBonificacion key={b.clave} b={b} producto={producto} onCambiar={(c) => props.onCambiar(b.clave, c)} onQuitar={() => props.onQuitar(b.clave)} />;
          })}
        </ul>
      )}
      {buscando ? <Agregar producto={props.producto} productos={props.productos} onAgregar={props.onAgregar} onListo={() => setBuscando(false)} /> : (
        <button type="button" onClick={() => setBuscando(true)} className="inline-flex w-fit items-center gap-1.5 text-xs font-black text-mint-dark hover:underline">
          <Plus size={14} aria-hidden /> Otra bonificación
        </button>
      )}
    </div>
  );
}
