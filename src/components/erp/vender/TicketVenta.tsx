/**
 * TicketVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta principal de «Venta actual» en /vender: lista
 *            editable de combos y productos o, vacía, los productos a la
 *            vista para tocarlos.
 *
 * POR QUÉ EXISTE: Aprovecha el alto del panel izquierdo y siempre deja a
 *            mano cómo agregar otro producto, con o sin lector.
 *
 * DEPENDE DE: LineaMadre.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
import { Plus, ShoppingCart } from 'lucide-react';
import type { ReactNode } from 'react';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { GrupoCombo } from '@/lib/ticketCombo';
import type { AccionesTicket } from './AccionesLinea';
import { ComboEnTicket } from './ComboEnTicket';
import { LineaMadre } from './LineaMadre';

interface TicketVentaProps extends AccionesTicket {
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[];
  combos: GrupoCombo[];
  onQuitarCombo: (no: number) => void;
  // Los productos a la vista, mientras la venta está vacía.
  productos: ReactNode;
  onAgregarMas: () => void;
}

function BotonAgregar({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" tabIndex={-1} onClick={onClick}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-tile text-sm font-semibold text-primary ring-1 ring-line transition-colors hover:bg-light dark:text-dark">
      <Plus size={17} aria-hidden /> Agregar otro producto
    </button>
  );
}

export function TicketVenta(props: TicketVentaProps) {
  const { grupos, combos } = props;
  const totalItems = grupos.length + combos.length;
  const vacio = totalItems === 0;
  return (
    <section aria-label="Venta actual" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-dark">
          <ShoppingCart size={16} className="text-primary dark:text-dark" aria-hidden /> {vacio ? 'Toque un producto para venderlo' : 'Venta actual'}
        </span>
        {!vacio && <span className="tabular rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary dark:text-dark">{totalItems} {totalItems === 1 ? 'producto' : 'productos'}</span>}
      </header>
      {vacio ? <div className="min-h-0 flex-1 overflow-y-auto p-3.5">{props.productos}</div> : (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3.5">
          <ul aria-label="Ticket" className="flex flex-col gap-2.5">
            {combos.map((g) => <ComboEnTicket key={g.instancia.no} grupo={g} onQuitar={props.onQuitarCombo} />)}
            {grupos.map((g) => (
              <LineaMadre key={g.producto.productoId} producto={g.producto} lineas={g.lineas}
                onQuitar={props.onQuitar} onQuitarTodas={props.onQuitarTodas} onSumar={props.onSumar}
                onCambiar={props.onCambiar} onCambiarTodas={props.onCambiarTodas} onPonerCantidad={props.onPonerCantidad} />
            ))}
          </ul>
          <BotonAgregar onClick={props.onAgregarMas} />
        </div>
      )}
    </section>
  );
}
