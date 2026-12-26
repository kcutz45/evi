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
 *            Quitar una pide confirmar: la X está al lado de la cantidad y
 *            era fácil borrarla sin querer (prueba del usuario).
 *
 * USADO EN:   components/erp/compras/recepcion/FilaRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Gift, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { llevaExistencia } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion } from '@/types/compras';
import { BuscadorProducto } from '../../inventario/BuscadorProducto';
import { CAMPO } from '../../inventario/CampoFila';
import { BOTON_CHIP, CamposLote } from './CamposLote';
import { useAlPedir } from './modoLineas';
import { SelectorSabor } from './SelectorSabor';

interface BonificacionesLineaProps {
  linea: LineaRecepcion;
  producto: Producto;
  productos: Producto[];
  onAgregar: (p: Producto, presentacionId?: string, varianteId?: string) => void;
  onCambiar: (claveB: string, cambio: Partial<Bonificacion>) => void;
  onQuitar: (claveB: string) => void;
}

// Qué pasa si se quita: si venía del pedido, queda como que no vino.
function avisoQuitar(b: Bonificacion, pedir: boolean): string {
  if (pedir) return '¿Quitar esta bonificación del pedido?';
  if (b.pedido) return `Venía en el pedido (${b.pedido.pedidas}). Si la quita, se guarda como que no vino y no entra al inventario.`;
  return '¿Quitar esta bonificación? No entra al inventario.';
}

function ConfirmarQuitar({ texto, onSi, onNo }: { texto: string; onSi: () => void; onNo: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">
      <span className="mr-auto min-w-[12rem]">{texto}</span>
      <button type="button" onClick={onNo} autoFocus className="min-h-11 rounded-tile bg-surface px-3 font-semibold text-dark ring-1 ring-line hover:ring-dark lg:h-9 lg:min-h-0">No, dejarla</button>
      <button type="button" onClick={onSi} className="min-h-11 rounded-tile bg-dark px-3 font-semibold text-surface hover:opacity-90 lg:h-9 lg:min-h-0">Sí, quitar</button>
    </div>
  );
}

function FilaBonificacion({ b, producto, onCambiar, onQuitar }: { b: Bonificacion; producto: Producto; onCambiar: (c: Partial<Bonificacion>) => void; onQuitar: () => void }) {
  const pedir = useAlPedir();
  const [seguro, setSeguro] = useState(false);
  return (
    <li className="flex flex-col gap-2 border-t border-line pt-2 first:border-0 first:pt-0">
      <div className="grid grid-cols-[minmax(0,1fr)_5rem_auto] items-center gap-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_6rem_auto]">
        <p className="col-span-3 flex min-w-0 items-center gap-2 text-sm font-semibold xl:col-span-1">
          <Gift size={16} className="flex-none text-mint-dark" aria-hidden /> <span className="truncate">{producto.nombre}</span>
        </p>
        <select value={b.presentacionId} onChange={(e) => onCambiar({ presentacionId: e.target.value })} aria-label="Presentación de la bonificación" className={CAMPO}>
          {producto.presentaciones.map((p) => <option key={p.id} value={p.id}>{nombrePresentable(p.nombre)}{p.factor > 1 ? ` (${p.factor})` : ''}</option>)}
        </select>
        <input inputMode="decimal" value={b.cantidad} onChange={(e) => onCambiar({ cantidad: e.target.value })} placeholder="Cuántas" aria-label={pedir ? 'Cuántas entrega de bonificación' : 'Cuántas vinieron de bonificación'} className={CAMPO} />
        <button type="button" onClick={() => setSeguro(true)} aria-label={`Quitar bonificación de ${producto.nombre}`} aria-expanded={seguro}
          className="grid size-11 place-items-center rounded-tile text-muted hover:bg-surface hover:text-dark lg:size-9"><X size={16} aria-hidden /></button>
      </div>
      <div className="xl:max-w-xs"><SelectorSabor producto={producto} valor={b.varianteId} onCambiar={(varianteId) => onCambiar({ varianteId })} /></div>
      {seguro && <ConfirmarQuitar texto={avisoQuitar(b, pedir)} onSi={onQuitar} onNo={() => setSeguro(false)} />}
      {producto.vence && !pedir && <CamposLote lote={b.lote} vence={b.vence} onCambiar={onCambiar} />}
    </li>
  );
}

function Agregar({ producto, productos, onAgregar, onListo, varianteId }: Pick<BonificacionesLineaProps, 'producto' | 'productos' | 'onAgregar'> & { onListo: () => void; varianteId?: string }) {
  const elegir = (p: Producto, presentacionId?: string, sabor?: string) => { onAgregar(p, presentacionId, sabor); onListo(); };
  const pedir = useAlPedir();
  return (
    <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
      <div className="min-w-0 flex-1">
        <BuscadorProducto productos={productos.filter(llevaExistencia)} onElegir={elegir} placeholder={pedir ? '¿Qué entrega de bonificación? Busque el producto' : '¿Qué vino de bonificación? Busque el producto'} autoFocus />
      </div>
      <button type="button" onClick={() => elegir(producto, undefined, varianteId)} className="h-12 rounded-tile bg-surface px-3 text-sm font-semibold ring-1 ring-line hover:ring-dark">
        Lo mismo ({producto.nombre})
      </button>
      <button type="button" onClick={onListo} className="h-12 rounded-tile px-3 text-sm font-medium text-muted hover:text-dark">Cancelar</button>
    </div>
  );
}

export function BonificacionesLinea(props: BonificacionesLineaProps) {
  const [buscando, setBuscando] = useState(false);
  const porId = new Map(props.productos.map((p) => [p.id, p]));
  const hay = props.linea.bonificaciones.length > 0;
  const pedir = useAlPedir();
  if (!hay && !buscando) {
    return (
      <button type="button" onClick={() => setBuscando(true)} className={cn(BOTON_CHIP, 'bg-mint-soft text-mint-dark ring-mint/40 hover:ring-mint-dark')}>
        <Gift size={14} aria-hidden /> Agregar bonificación
      </button>
    );
  }
  return (
    <div className="flex basis-full flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line">
      <p className="text-xs font-medium uppercase tracking-wide text-mint-dark">{pedir ? 'Bonificación del proveedor' : 'Bonificación recibida'} · sin costo</p>
      {hay && (
        <ul className="flex flex-col gap-2">
          {props.linea.bonificaciones.map((b) => {
            const producto = porId.get(b.productoId);
            return producto && <FilaBonificacion key={b.clave} b={b} producto={producto} onCambiar={(c) => props.onCambiar(b.clave, c)} onQuitar={() => props.onQuitar(b.clave)} />;
          })}
        </ul>
      )}
      {buscando ? <Agregar producto={props.producto} productos={props.productos} onAgregar={props.onAgregar} onListo={() => setBuscando(false)} varianteId={props.linea.varianteId} /> : (
        <button type="button" onClick={() => setBuscando(true)} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-xs font-medium text-mint-dark hover:underline lg:min-h-0">
          <Plus size={14} aria-hidden /> Otra bonificación
        </button>
      )}
    </div>
  );
}
