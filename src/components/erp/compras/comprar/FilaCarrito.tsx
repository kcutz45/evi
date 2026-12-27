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

import { Minus, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { nombrePresentable } from '@/lib/catalogo';
import { contenidoDe } from '@/lib/carritoCompra';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { lotePendiente, presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { UltimaCompra } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { IconoProducto } from '../../productos/lista/ComunProductos';
import { useAlPedir } from '../recepcion/modoLineas';
import { PreciosAnteriores } from './PreciosAnteriores';

interface FilaCarritoProps {
  linea: LineaRecepcion;
  producto: Producto;
  proveedorId: string;
  precios: UltimaCompra[];
  falta: string | null;
  hayAviso: boolean;
  // Segundo renglón del mismo producto: no repite el nombre ni los precios anteriores.
  seguido: boolean;
  // Botones para llevarlo también en otra presentación (solo en el último renglón).
  otras: ReactNode;
  onAbrir: () => void;
  onCantidad: (cantidad: string) => void;
  onCosto: (costo: string) => void;
  // Lo que el proveedor da sin cobrar.
  bonificacion: ReactNode;
  onQuitar: () => void;
}

const SUAVE = 'text-dark hover:bg-track';
const BOTON = 'grid size-11 flex-none place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:size-9';

function Cantidad({ nombre, valor, onCantidad }: { nombre: string; valor: string; onCantidad: (v: string) => void }) {
  const n = Number(valor) || 0;
  return (
    <div role="group" aria-label={`Cantidad de ${nombre}`} className="flex w-fit items-center rounded-full bg-surface p-0.5 ring-1 ring-line">
      <button type="button" className={cn(BOTON, SUAVE)} disabled={n <= 1} onClick={() => onCantidad(String(n - 1))} aria-label="Quitar uno"><Minus size={16} aria-hidden /></button>
      <input inputMode="decimal" value={valor} onChange={(e) => onCantidad(e.target.value)} placeholder="0" aria-label={`Cantidad de ${nombre}`}
        className="tabular h-9 w-12 rounded-tile bg-transparent text-center text-base lg:text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
      <button type="button" className={cn(BOTON, 'bg-primary text-white hover:bg-primary-dark')} onClick={() => onCantidad(String(n + 1))} aria-label="Agregar uno"><Plus size={16} aria-hidden /></button>
    </div>
  );
}

function Notas({ linea, producto, hayAviso, falta }: Pick<FilaCarritoProps, 'linea' | 'producto' | 'hayAviso' | 'falta'>) {
  const pedir = useAlPedir();
  const notas = [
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
  const contenido = pres ? contenidoDe(producto, pres) : null;
  const presentacion = pres ? `${nombrePresentable(pres.nombre)}${contenido ? ` (${contenido})` : ''}` : '';
  const nombre = `${nombreConSabor(producto, linea.varianteId)}, ${presentacion}`;
  const sinCosto = !linea.costo.trim();
  return (
    <li className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-2 md:grid-cols-[minmax(0,1fr)_auto_6.5rem_auto]', p.falta && 'rounded-tile bg-gold-soft/40 px-3 ring-1 ring-gold')}>
      <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-3 md:col-span-1">
        <button type="button" onClick={p.onAbrir} aria-label={`Cambiar ${nombre}`} className="flex min-h-11 min-w-0 flex-1 basis-full items-center md:basis-48 gap-3 text-left lg:min-h-0">
          {p.seguido ? <span className="w-11 flex-none" aria-hidden /> : <IconoProducto tipo={producto.tipo} />}
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm text-dark">
              {!p.seguido && <span className="font-semibold">{nombreConSabor(producto, linea.varianteId)} </span>}
              <span className={cn(p.seguido ? 'font-medium' : 'text-muted')}>{presentacion}</span>
            </span>
            <Notas linea={linea} producto={producto} hayAviso={p.hayAviso} falta={p.falta} />
          </span>
        </button>
        <label className="order-1 flex items-center gap-2 text-xs text-muted">
          <span className="whitespace-nowrap">Costo Q</span>
          <input inputMode="decimal" value={linea.costo} onChange={(e) => p.onCosto(e.target.value)} placeholder="0.00" aria-label={`Costo de ${nombre}`}
            className={cn('tabular h-11 w-24 rounded-tile bg-surface px-2.5 text-right text-base font-semibold text-dark ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:text-sm', sinCosto ? 'ring-gold-dark' : 'ring-line')} />
        </label>
        {p.otras}
        {!p.seguido && p.precios.length > 0 && <div className="order-1 md:order-2 md:basis-full md:pl-14"><PreciosAnteriores precios={p.precios} proveedorId={p.proveedorId} factor={pres?.factor ?? 1} /></div>}
      </div>
      <Cantidad nombre={nombre} valor={linea.cantidad} onCantidad={p.onCantidad} />
      <div className="flex items-center justify-end gap-1 md:contents">
        <span className="tabular whitespace-nowrap text-right font-semibold">{sinCosto ? '—' : formatCurrency(subtotalRecepcion(linea))}</span>
        <button type="button" onClick={p.onQuitar} aria-label={`Quitar ${nombre}`} className={cn(BOTON, 'text-muted hover:bg-track')}><Trash2 size={16} aria-hidden /></button>
      </div>
      <div className="col-span-full md:pl-14">{p.bonificacion}</div>
    </li>
  );
}
