/**
 * RenglonResumen.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto en el resumen de la compra: nombre, cantidad por costo, subtotal y bonificaciones.
 *
 * POR QUÉ EXISTE: El resumen se ve igual en el ticket y en la revisión final.
 *
 * DEPENDE DE: lib/recepcion.ts, CifraTabla
 * USADO EN:   TicketCompra, ProductosRevision
 * ---------------------------------------------------------------
 */
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { CifraTabla } from '../../CifraTabla';

export const cuanto = (l: { cantidad: string; presentacionId: string }, p: Producto) =>
  `${l.cantidad} ${enPlural(Number(l.cantidad) || 0, nombrePresentable(presentacionDe(l, p)?.nombre ?? '')).toLowerCase()}`;

export function RenglonResumen({ l, porId }: { l: LineaRecepcion; porId: Map<string, Producto> }) {
  const p = porId.get(l.productoId);
  if (!p) return null;
  return (
    <li className="py-2.5">
      <div className="flex items-baseline justify-between gap-3 text-sm text-dark">
        <span className="min-w-0 break-words font-medium">{nombreConSabor(p, l.varianteId)}</span>
        <span className="flex-none"><CifraTabla monto={subtotalRecepcion(l)} ancho="min-w-[4.5rem]" /></span>
      </div>
      <p className="tabular text-xs text-muted">{cuanto(l, p)} × {formatCurrency(leerMonto(l.costo) ?? 0)}</p>
      {l.bonificaciones.map((b) => {
        const pb = porId.get(b.productoId);
        return pb && <p key={b.clave} className="text-xs text-mint-dark">Bonificación: {cuanto(b, pb)} de {nombreConSabor(pb, b.varianteId)}</p>;
      })}
    </li>
  );
}
