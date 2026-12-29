/**
 * FilaRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto pagado que llegó: presentación, cuántas, costo
 *            de cada una y subtotal; lote si lo pide; y debajo lo que
 *            vino de bonificación por él.
 *
 * POR QUÉ EXISTE: Se recibe como dice el envío: "100 fardos a Q88". Solo
 *            la línea en la que se trabaja va abierta (en PC en columnas,
 *            cada campo con su etiqueta); las demás se cierran como
 *            ticket (TicketRecepcion).
 *
 * USADO EN:   components/erp/compras/recepcion/PasosFinRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronUp, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { costoPorBase } from '@/lib/inventarioInicial';
import { presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { partesLinea } from '@/lib/unidadesRecepcion';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion } from '@/types/compras';
import { CAMPO } from '../../inventario/CampoFila';
import { BonificacionesLinea } from './BonificacionesLinea';
import { CamposLote } from './CamposLote';
import { DesgloseUnidades } from './DesgloseUnidades';
import { SelectorSabor } from './SelectorSabor';
import { useAlPedir } from './modoLineas';
import { TicketRecepcion } from './TicketRecepcion';

// Producto | Presentación | Cantidad | Costo de cada una | Subtotal | quitar
const COLUMNAS = '2xl:grid-cols-[minmax(0,1.45fr)_minmax(7.25rem,1fr)_5.5rem_minmax(7.5rem,0.9fr)_6.25rem_2.25rem]';

interface FilaRecepcionProps {
  linea: LineaRecepcion;
  producto: Producto;
  productos: Producto[];
  falta: string | null;
  avisos: string[];
  // Solo la línea en la que se trabaja va abierta; las demás, como ticket.
  abierta: boolean;
  onAbrir: () => void;
  onCerrar: () => void;
  onCambiar: (cambio: Partial<LineaRecepcion>) => void;
  onQuitar: () => void;
  onAgregarBonificacion: (p: Producto, presentacionId?: string, varianteId?: string) => void;
  onCambiarBonificacion: (claveB: string, cambio: Partial<Bonificacion>) => void;
  onQuitarBonificacion: (claveB: string) => void;
}

// La etiqueta va arriba de cada campo: solo la línea abierta los muestra.
function Celda({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="truncate text-xs font-medium uppercase tracking-wide text-muted">{etiqueta}</span>
      {children}
    </label>
  );
}

function Campos({ linea, producto, onCambiar }: Pick<FilaRecepcionProps, 'linea' | 'producto' | 'onCambiar'>) {
  const pres = presentacionDe(linea, producto)?.nombre.toLowerCase() ?? 'unidad';
  return (
    <>
      <Celda etiqueta="Presentación">
        <select value={linea.presentacionId} onChange={(e) => onCambiar({ presentacionId: e.target.value })} className={CAMPO}>
          {producto.presentaciones.map((p) => <option key={p.id} value={p.id}>{nombrePresentable(p.nombre)}{p.factor > 1 ? ` (${p.factor})` : ''}</option>)}
        </select>
      </Celda>
      <Celda etiqueta="Cantidad"><input inputMode="decimal" value={linea.cantidad} onChange={(e) => onCambiar({ cantidad: e.target.value })} placeholder="0" className={CAMPO} /></Celda>
      <Celda etiqueta={`Costo por ${pres}`}>
        <input inputMode="decimal" value={linea.costo} onChange={(e) => onCambiar({ costo: e.target.value })} placeholder={`Q por ${pres}`} aria-label={`Costo por ${pres}`} className={CAMPO} />
      </Celda>
    </>
  );
}

// Si vino del pedido: cuántas se pidieron, y si se cambió la presentación ya no cuenta.
function NotaPedido({ linea }: { linea: LineaRecepcion }) {
  if (!linea.pedido) return null;
  if (linea.pedido.presentacionId !== linea.presentacionId) {
    return <p className="rounded-tile bg-gold-soft px-3 py-1.5 text-xs font-medium text-gold-ink">Presentación distinta a la del pedido: se registra en el inventario, sin descontarse del pedido.</p>;
  }
  return <p className="text-xs font-medium text-primary">Del pedido: solicitó {linea.pedido.pedidas}.</p>;
}

// Lote (si vence) y bonificación, uno al lado del otro mientras están cerrados.
function Extras(props: FilaRecepcionProps) {
  const { linea, producto } = props;
  const pedir = useAlPedir();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {producto.vence && !pedir && <CamposLote lote={linea.lote} vence={linea.vence} onCambiar={props.onCambiar} />}
      <BonificacionesLinea linea={linea} producto={producto} productos={props.productos} onAgregar={props.onAgregarBonificacion}
        onCambiar={props.onCambiarBonificacion} onQuitar={props.onQuitarBonificacion} />
    </div>
  );
}

export function FilaRecepcion(props: FilaRecepcionProps) {
  const { linea, producto, falta, avisos, onCambiar } = props;
  if (!props.abierta) return <TicketRecepcion linea={linea} producto={producto} falta={falta} onAbrir={props.onAbrir} />;
  const quitar = <button type="button" onClick={props.onQuitar} aria-label={`Quitar ${producto.nombre}`}
    className="grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-light hover:text-dark lg:size-9"><X size={18} aria-hidden /></button>;
  const porBase = costoPorBase(linea, producto);
  const partes = partesLinea(linea, producto, new Map(props.productos.map((p) => [p.id, p])));
  return (
    <li className={cn('flex flex-col gap-2 rounded-card bg-surface p-3 ring-1', falta ? 'ring-gold' : 'ring-line')}>
      <div className={cn(COLUMNAS, 'grid grid-cols-2 items-end gap-2')}>
        <div className="col-span-2 flex items-center justify-between gap-2 2xl:col-span-1 2xl:h-11">
          <button type="button" onClick={props.onCerrar} aria-label={`Cerrar ${producto.nombre}`} className="flex min-h-11 min-w-0 items-center gap-1.5 text-left font-semibold leading-tight hover:text-primary lg:min-h-0">
            <ChevronUp size={16} className="flex-none text-muted" aria-hidden /> {producto.nombre}
          </button>
          <span className="2xl:hidden">{quitar}</span>
        </div>
        <Campos linea={linea} producto={producto} onCambiar={onCambiar} />
        <p className="tabular whitespace-nowrap flex h-11 items-center justify-end text-lg font-semibold">{formatCurrency(subtotalRecepcion(linea))}</p>
        <span className="hidden h-11 items-center 2xl:flex">{quitar}</span>
      </div>
      <div className="2xl:max-w-xs"><SelectorSabor producto={producto} valor={linea.varianteId} onCambiar={(varianteId) => onCambiar({ varianteId })} /></div>
      <NotaPedido linea={linea} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Extras {...props} />
        {porBase && <p className="text-xs font-medium text-muted">{porBase}</p>}
      </div>
      <DesgloseUnidades partes={partes} productoId={producto.id} />
      {avisos.map((a) => <p key={a} className="rounded-tile bg-gold-soft px-3 py-1.5 text-xs font-medium text-gold-ink">{a}</p>)}
      {falta && <p className="text-xs font-medium text-gold-dark">{falta}</p>}
    </li>
  );
}
