/**
 * LineaTicketCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en el ticket de compra: presentación, cantidad, costo, con qué compararlo, bonificación y subtotal.
 *
 * POR QUÉ EXISTE: El ticket es angosto: el renglón va en columna y el detalle (lote, sabor) se abre a la izquierda.
 *
 * DEPENDE DE: FilaCarrito, GrupoCarrito, CostosLinea, BonificacionCarrito, lib/carritoCompra.ts
 * USADO EN:   components/erp/compras/comprar/TicketCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Cotizar } from '@/hooks/useCotizar';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { contenidoDe, totalDelGrupo, type GrupoLineas } from '@/lib/carritoCompra';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { leerMonto } from '@/lib/formatCurrency';
import { lotePendiente, presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { CostoProveedor } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { CifraTabla } from '../../CifraTabla';
import { useAlPedir } from '../recepcion/modoLineas';
import { BonificacionCarrito } from './BonificacionCarrito';
import { CostosLinea } from './CostosLinea';
import { BotonCotizar, CotizadoPorOtros } from './CotizarLinea';
import { CantidadCompra } from './FilaCarrito';
import { OtrasPresentaciones } from './GrupoCarrito';

export type FormaTicket = FormaLineas & { proveedorId: string; falta: string | null };

interface LineaTicketCompraProps {
  grupo: GrupoLineas;
  producto: Producto;
  productos: Producto[];
  forma: FormaTicket;
  precios: CostoProveedor[] | null;
  cotizar: Cotizar;
}

function CostoYCantidad({ l, nombre, forma }: { l: LineaRecepcion; nombre: string; forma: FormaTicket }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <CantidadCompra nombre={nombre} valor={l.cantidad} onCantidad={(cantidad) => forma.cambiar(l.clave, { cantidad })} />
      <label className="flex items-center gap-1.5 text-xs text-muted">
        <span>× Q</span>
        <input inputMode="decimal" value={l.costo} onChange={(e) => forma.cambiar(l.clave, { costo: e.target.value })} placeholder="0.00" aria-label={`Costo de ${nombre}`}
          className={cn('tabular h-11 w-24 rounded-tile bg-surface px-2.5 text-right text-base font-semibold text-dark ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:text-sm', l.costo.trim() ? 'ring-line' : 'ring-gold-dark')} />
      </label>
    </div>
  );
}

function Renglon({ l, ...p }: { l: LineaRecepcion; otras: ReactNode } & Omit<LineaTicketCompraProps, 'grupo'>) {
  const { producto, forma } = p;
  const pedir = useAlPedir();
  const pres = presentacionDe(l, producto);
  // «Caja de 100» ya dice cuántas trae.
  const contenido = pres && !pres.nombre.includes(String(pres.factor)) ? contenidoDe(producto, pres) : null;
  const presentacion = pres ? `${nombrePresentable(pres.nombre)}${contenido ? ` (${contenido})` : ''}` : '';
  const nombre = `${nombreConSabor(producto, l.varianteId)}, ${presentacion}`;
  const falta = forma.marcar ? forma.faltas.get(l.clave) ?? null : null;
  const aviso = falta ?? forma.avisos.get(l.clave)?.[0] ?? null;
  return (
    <li className={cn('flex flex-col gap-1', falta && 'rounded-tile bg-gold-soft/40 p-2 ring-1 ring-gold')}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => forma.abrir(l.clave)} aria-label={`Editar ${nombre}`} className="min-h-11 min-w-0 flex-1 text-left text-xs text-muted hover:text-dark hover:underline lg:min-h-7">
          {presentacion}{!pedir && lotePendiente(l, producto) && ' · Lote pendiente'}
        </button>
        <span className="flex-none text-sm font-semibold text-dark">{l.costo.trim() ? <CifraTabla monto={subtotalRecepcion(l)} /> : 'Sin costo'}</span>
        <button type="button" onClick={() => forma.quitar(l.clave)} aria-label={`Quitar ${nombre}`} className="-mr-1.5 grid size-11 flex-none place-items-center rounded-full text-muted hover:bg-track lg:size-8"><Trash2 size={15} aria-hidden /></button>
      </div>
      <CostoYCantidad l={l} nombre={nombre} forma={forma} />
      {aviso && <p className="text-xs font-semibold text-gold-ink">{aviso}</p>}
      <CostosLinea precios={p.precios} proveedorId={forma.proveedorId} factor={pres?.factor ?? 1} costoActual={leerMonto(l.costo)} />
      <CotizadoPorOtros cotizar={p.cotizar} linea={l} producto={producto} />
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 [&>div]:ml-0">
        {p.otras}
        <BonificacionCarrito linea={l} producto={producto} productos={p.productos} forma={forma} />
      </div>
    </li>
  );
}

export function LineaTicketCompra({ grupo, ...p }: LineaTicketCompraProps) {
  const { lineas } = grupo;
  const otras = (
    <>
      <OtrasPresentaciones producto={p.producto} lineas={lineas} forma={p.forma} />
      <BotonCotizar cotizar={p.cotizar} lineas={lineas} producto={p.producto} />
    </>
  );
  return (
    <li className="flex flex-col gap-1.5 py-3">
      <h3 className="break-words text-sm font-semibold text-dark">{nombreConSabor(p.producto, lineas[0]?.varianteId)}</h3>
      <ul aria-label={p.producto.nombre} className="flex flex-col gap-2">{lineas.map((l, i) => <Renglon key={l.clave} l={l} {...p} otras={i === lineas.length - 1 && otras} />)}</ul>
      {lineas.length > 1 && <p className="tabular text-xs text-muted">Total: <span className="font-semibold text-dark">{totalDelGrupo(p.producto, lineas)}</span></p>}
    </li>
  );
}
