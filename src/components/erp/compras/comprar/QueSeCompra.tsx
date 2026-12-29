/**
 * QueSeCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En qué presentación y de qué sabor es el renglón, elegido ahí mismo.
 *
 * POR QUÉ EXISTE: El ticket pedía el sabor sin dejar elegirlo (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/carritoCompra.ts, lib/sabores.ts
 * USADO EN:   LineaTicketCompra
 * ---------------------------------------------------------------
 */
import type { FormaLineas } from '@/hooks/useRecepcion';
import { contenidoDe } from '@/lib/carritoCompra';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { conSabores } from '@/lib/sabores';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';

const ELEGIR = 'h-11 min-w-0 max-w-full rounded-tile bg-surface px-2 text-base ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-8 lg:text-sm';

// «Caja de 100» ya dice cuántas trae.
export function textoPresentacion(p: Producto, pres: PresentacionProducto): string {
  const contenido = pres.nombre.includes(String(pres.factor)) ? null : contenidoDe(p, pres);
  return `${nombrePresentable(pres.nombre)}${contenido ? ` (${contenido})` : ''}`;
}

interface QueSeCompraProps { l: LineaRecepcion; lineas: LineaRecepcion[]; producto: Producto; forma: FormaLineas }

export function QueSeCompra({ l, lineas, producto, forma }: QueSeCompraProps) {
  const una = producto.presentaciones.length === 1 ? producto.presentaciones[0] : undefined;
  // El mismo sabor en la misma presentación va en un solo renglón.
  const usado = (id: string) => lineas.some((x) => x !== l && x.varianteId === id && x.presentacionId === l.presentacionId);
  const sabor = producto.sabores.some((s) => s.id === l.varianteId) ? l.varianteId ?? '' : '';
  return (
    <div className="flex flex-wrap items-center gap-2">
      {conSabores(producto) && (
        <select value={sabor} onChange={(e) => forma.cambiar(l.clave, { varianteId: e.target.value })} aria-label={`Sabor de ${producto.nombre}`}
          className={cn(ELEGIR, 'flex-1 basis-32 font-semibold', sabor ? 'text-dark ring-line' : 'text-gold-ink ring-gold')}>
          <option value="" disabled>Seleccione el sabor</option>
          {producto.sabores.map((s) => <option key={s.id} value={s.id} disabled={usado(s.id)}>{s.nombre}</option>)}
        </select>
      )}
      {una ? <span className="text-sm text-muted">{textoPresentacion(producto, una)}</span> : (
        <select value={l.presentacionId} onChange={(e) => forma.cambiar(l.clave, { presentacionId: e.target.value })} aria-label={`Presentación de ${producto.nombre}`}
          className={cn(ELEGIR, 'flex-1 basis-32 text-dark ring-line')}>
          {producto.presentaciones.map((x) => <option key={x.id} value={x.id}>{textoPresentacion(producto, x)}</option>)}
        </select>
      )}
    </div>
  );
}
