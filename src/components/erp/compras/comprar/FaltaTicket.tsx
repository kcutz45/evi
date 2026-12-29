/**
 * FaltaTicket.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué productos detienen la compra y por qué; tocar uno lleva a él.
 *
 * POR QUÉ EXISTE: «Revise los marcados» no decía cuál: el producto podía estar fuera de la vista (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/carritoCompra.ts
 * USADO EN:   TicketCompra
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight } from 'lucide-react';
import type { Producto } from '@/types/catalogo';
import type { FormaTicket } from './LineaTicketCompra';

// El ticket se pinta en la columna y en la hoja del celular: se va al que se ve.
function irA(clave: string) {
  const visible = [...document.querySelectorAll<HTMLElement>(`[data-linea="${clave}"]`)].find((e) => e.offsetParent !== null);
  visible?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  visible?.querySelector<HTMLElement>('select, input')?.focus({ preventScroll: true });
}

export function FaltaTicket({ forma, productos }: { forma: FormaTicket; productos: Producto[] }) {
  if (!forma.marcar || !forma.falta) return null;
  const pendientes = forma.lineas.flatMap((l) => {
    const falta = forma.faltas.get(l.clave);
    return falta ? [{ clave: l.clave, falta, nombre: productos.find((p) => p.id === l.productoId)?.nombre ?? 'Producto' }] : [];
  });
  if (pendientes.length === 0) return <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{forma.falta}</p>;
  return (
    <div role="alert" className="max-h-40 overflow-y-auto rounded-tile bg-gold-soft px-3 py-2 text-gold-ink">
      <p className="text-sm font-semibold">Para continuar, complete:</p>
      <ul>
        {pendientes.map((x) => (
          <li key={x.clave}>
            <button type="button" onClick={() => irA(x.clave)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-xs hover:underline lg:min-h-8">
              <span className="min-w-0 break-words"><span className="font-semibold">{x.nombre}:</span> {x.falta}</span> <ArrowRight size={14} className="flex-none" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
