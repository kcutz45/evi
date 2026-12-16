/**
 * TicketVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El ticket: los combos arriba y luego los productos
 *            sueltos agrupados por madre (lo último leído arriba) o,
 *            vacío, cómo empezar.
 *
 * POR QUÉ EXISTE: Separa la lista del panel del total. Solo pinta.
 *
 * DEPENDE DE: LineaMadre.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts, lib/ticketCombo.ts (tipos)
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
import { ScanBarcode, ShoppingCart } from 'lucide-react';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { GrupoCombo } from '@/lib/ticketCombo';
import { ComboEnTicket } from './ComboEnTicket';
import { LineaMadre } from './LineaMadre';

interface TicketVentaProps {
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[];
  combos: GrupoCombo[];
  onQuitarCombo: (no: number) => void;
  onQuitar: (piezaId: number) => void;
  onQuitarTodas: (ids: number[]) => void;
  onSumar: (productoId: string, varianteId: string, presentacionId: string) => boolean;
  onCambiar: (piezaId: number, presentacionId: string) => boolean;
  onCambiarTodas: (ids: number[], presentacionId: string) => boolean;
}

export function TicketVenta({ grupos, combos, onQuitarCombo, onQuitar, onQuitarTodas, onSumar, onCambiar, onCambiarTodas }: TicketVentaProps) {
  if (grupos.length === 0 && combos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2.5 rounded-card bg-surface px-5 py-6 text-center shadow-card ring-1 ring-line sm:px-6 sm:py-12">
        <span className="grid size-11 place-items-center rounded-tile bg-track text-muted"><ScanBarcode size={22} strokeWidth={1.75} aria-hidden /></span>
        <p className="text-base font-semibold tracking-tight text-dark">Escaneá o buscá un producto</p>
        <p className="max-w-lg text-sm font-normal text-muted">Los productos con código o presentación única se suman directo al ticket. Si tiene sabores o presentaciones, elegís cuántas lleva.</p>
      </div>
    );
  }
  const totalItems = grupos.length + combos.length;
  return (
    <section aria-label="Carrito" className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          <ShoppingCart size={14} aria-hidden /> Carrito
        </span>
        <span className="tabular text-xs font-medium text-muted">
          {totalItems} {totalItems === 1 ? 'ítem' : 'ítems'}
        </span>
      </div>
      <ul aria-label="Ticket" className="flex flex-col gap-2.5">
        {combos.map((g) => <ComboEnTicket key={g.instancia.no} grupo={g} onQuitar={onQuitarCombo} />)}
        {grupos.map((g) => (
          <LineaMadre key={g.producto.productoId} producto={g.producto} lineas={g.lineas}
            onQuitar={onQuitar} onQuitarTodas={onQuitarTodas} onSumar={onSumar} onCambiar={onCambiar} onCambiarTodas={onCambiarTodas} />
        ))}
      </ul>
    </section>
  );
}
