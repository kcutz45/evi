/**
 * FilaCarrito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto del carrito de compra: nombre, precio, cantidad con − y +, subtotal y quitar.
 *
 * POR QUÉ EXISTE: El dueño pidió que comprar se sintiera como un carrito; el detalle (lote, bonificación, sabor) se abre solo si hace falta.
 *
 * DEPENDE DE: lib/recepcion.ts, lib/unidadesRecepcion.ts, ./PreciosAnteriores.tsx
 * USADO EN:   components/erp/compras/comprar/PasoArmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { lotePendiente, presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { UltimaCompra } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { useAlPedir } from '../recepcion/modoLineas';
import { PreciosAnteriores } from './PreciosAnteriores';

interface FilaCarritoProps {
  linea: LineaRecepcion;
  producto: Producto;
  proveedorId: string;
  precios: UltimaCompra[];
  falta: string | null;
  hayAviso: boolean;
  onAbrir: () => void;
  onCantidad: (cantidad: string) => void;
  onQuitar: () => void;
}

const BOTON = 'grid size-11 flex-none place-items-center rounded-full text-dark hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:size-9';

function Cantidad({ nombre, valor, onCantidad }: { nombre: string; valor: string; onCantidad: (v: string) => void }) {
  const n = Number(valor) || 0;
  return (
    <div role="group" aria-label={`Cantidad de ${nombre}`} className="flex w-fit items-center rounded-full bg-surface p-0.5 ring-1 ring-line">
      <button type="button" className={BOTON} disabled={n <= 1} onClick={() => onCantidad(String(n - 1))} aria-label="Quitar uno"><Minus size={16} aria-hidden /></button>
      <input inputMode="decimal" value={valor} onChange={(e) => onCantidad(e.target.value)} placeholder="0" aria-label={`Cantidad de ${nombre}`}
        className="tabular h-9 w-12 rounded-tile bg-transparent text-center text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
      <button type="button" className={BOTON} onClick={() => onCantidad(String(n + 1))} aria-label="Agregar uno"><Plus size={16} aria-hidden /></button>
    </div>
  );
}

function Notas({ linea, producto, hayAviso, falta }: Pick<FilaCarritoProps, 'linea' | 'producto' | 'hayAviso' | 'falta'>) {
  const pedir = useAlPedir();
  const bonos = linea.bonificaciones.length;
  const notas = [
    bonos > 0 ? `${bonos} ${enPlural(bonos, 'bonificación')}` : null,
    !pedir && lotePendiente(linea, producto) ? 'Lote pendiente' : null,
  ].filter(Boolean).join(' · ');
  return (
    <>
      {notas && <span className="block text-xs text-muted">{notas}</span>}
      {(falta ?? (hayAviso ? 'Revise el costo' : null)) && <span className="block text-xs font-semibold text-gold-ink">{falta ?? 'Revise el costo'}</span>}
    </>
  );
}

export function FilaCarrito(p: FilaCarritoProps) {
  const { linea, producto } = p;
  const pres = presentacionDe(linea, producto);
  const nombre = nombreConSabor(producto, linea.varianteId);
  const sinCosto = !linea.costo.trim();
  return (
    <li className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 md:grid-cols-[minmax(0,1fr)_auto_6.5rem_auto]', p.falta && 'rounded-tile bg-gold-soft/40 px-3 ring-1 ring-gold')}>
      <div className="col-span-2 min-w-0 md:col-span-1">
        <button type="button" onClick={p.onAbrir} aria-label={`Cambiar ${nombre}`} className="flex min-h-11 w-full min-w-0 flex-col justify-center text-left lg:min-h-0">
          <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold hover:text-primary"><span className="min-w-0 break-words">{nombre}</span><Pencil size={13} className="flex-none text-muted" aria-hidden /></span>
          <span className={cn('block text-xs', sinCosto ? 'font-semibold text-gold-ink' : 'text-muted')}>{pres && nombrePresentable(pres.nombre)} · {sinCosto ? 'Falta el costo' : `Q${linea.costo}`}</span>
          <Notas linea={linea} producto={producto} hayAviso={p.hayAviso} falta={p.falta} />
        </button>
        <PreciosAnteriores precios={p.precios} proveedorId={p.proveedorId} factor={pres?.factor ?? 1} />
      </div>
      <Cantidad nombre={nombre} valor={linea.cantidad} onCantidad={p.onCantidad} />
      <div className="flex items-center justify-end gap-1 md:contents">
        <span className="tabular whitespace-nowrap text-right font-semibold">{sinCosto ? '—' : formatCurrency(subtotalRecepcion(linea))}</span>
        <button type="button" onClick={p.onQuitar} aria-label={`Quitar ${nombre}`} className={cn(BOTON, 'text-muted')}><Trash2 size={16} aria-hidden /></button>
      </div>
    </li>
  );
}
