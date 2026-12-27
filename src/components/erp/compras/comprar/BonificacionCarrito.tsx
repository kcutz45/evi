/**
 * BonificacionCarrito.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bonificación en la misma fila de la compra: un botón visible
 *            y, al tocarlo, la cantidad que se recibe sin costo.
 *
 * POR QUÉ EXISTE: Solo se encontraba al abrir el renglón, y nadie lo sabía
 *            (dueño, 27-dic-2026). Empieza con el mismo producto, por
 *            unidad, que es lo habitual; otro producto se elige aparte.
 *
 * DEPENDE DE: hooks/useRecepcion.ts, lib/catalogo.ts
 * USADO EN:   components/erp/compras/comprar/GrupoCarrito.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Gift, Minus, Plus, X } from 'lucide-react';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { nombrePresentable } from '@/lib/catalogo';
import type { Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion } from '@/types/compras';

interface BonificacionCarritoProps {
  linea: LineaRecepcion;
  producto: Producto;
  productos: Producto[];
  forma: FormaLineas;
}

const REDONDO = 'grid size-11 flex-none place-items-center rounded-full text-dark hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 lg:size-8';
const TEXTO = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-mint-dark hover:bg-mint-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8';

// La más pequeña: casi siempre regalan unidades sueltas.
const masPequena = (p: Producto) => p.presentaciones.reduce((a, b) => (b.factor < a.factor ? b : a), p.presentaciones[0]!);

function FilaBono({ b, producto, propio, forma, clave }: { b: Bonificacion; producto: Producto; propio: boolean; forma: FormaLineas; clave: string }) {
  const n = Number(b.cantidad) || 0;
  const poner = (cantidad: string) => forma.cambiarBonificacion(clave, b.clave, { cantidad });
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-tile bg-mint-soft px-3 py-1.5 text-sm">
      <span className="flex min-w-0 flex-1 basis-40 items-center gap-2 font-medium text-mint-dark"><Gift size={16} className="flex-none" aria-hidden /> <span className="min-w-0 break-words">{propio ? 'Bonificación' : `Bonificación: ${producto.nombre}`}</span></span>
      <span className="flex items-center rounded-full bg-surface ring-1 ring-line">
        <button type="button" className={REDONDO} disabled={n <= 1} onClick={() => poner(String(n - 1))} aria-label="Quitar una de bonificación"><Minus size={15} aria-hidden /></button>
        <input inputMode="decimal" value={b.cantidad} onChange={(e) => poner(e.target.value)} aria-label="Cantidad de bonificación" placeholder="0"
          className="tabular h-8 w-10 rounded-tile bg-transparent text-center text-base font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:text-sm" />
        <button type="button" className={REDONDO} onClick={() => poner(String(n + 1))} aria-label="Agregar una de bonificación"><Plus size={15} aria-hidden /></button>
      </span>
      <select value={b.presentacionId} onChange={(e) => forma.cambiarBonificacion(clave, b.clave, { presentacionId: e.target.value })} aria-label="Presentación de la bonificación"
        className="h-11 min-w-0 rounded-tile bg-surface px-2 text-base ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-8 lg:text-sm">
        {producto.presentaciones.map((x) => <option key={x.id} value={x.id}>{nombrePresentable(x.nombre)}</option>)}
      </select>
      <span className="whitespace-nowrap text-xs font-semibold text-mint-dark">Sin costo</span>
      <button type="button" className={REDONDO} onClick={() => forma.quitarBonificacion(clave, b.clave)} aria-label="Quitar la bonificación"><X size={15} aria-hidden /></button>
    </li>
  );
}

export function BonificacionCarrito({ linea, producto, productos, forma }: BonificacionCarritoProps) {
  const bonos = linea.bonificaciones;
  const delMismo = bonos.some((b) => b.productoId === producto.id);
  return (
    <div className="flex flex-col gap-1.5">
      {bonos.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {bonos.map((b) => {
            const p = productos.find((x) => x.id === b.productoId);
            return p && <FilaBono key={b.clave} b={b} producto={p} propio={p.id === producto.id} forma={forma} clave={linea.clave} />;
          })}
        </ul>
      )}
      <div className="flex flex-wrap">
        {!delMismo && <button type="button" onClick={() => forma.agregarBonificacion(linea.clave, producto, masPequena(producto).id, linea.varianteId)} className={TEXTO}><Gift size={15} aria-hidden /> Agregar bonificación</button>}
        {delMismo && <button type="button" onClick={() => forma.abrir(linea.clave)} className={TEXTO}><Plus size={15} aria-hidden /> Bonificar otro producto</button>}
      </div>
    </div>
  );
}
