/**
 * TicketVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta principal de «Venta actual» en /vender: lista
 *            editable de combos y productos o, vacía, un renglón que dice
 *            qué hacer.
 *
 * POR QUÉ EXISTE: Aprovecha el alto del panel izquierdo y siempre deja a
 *            mano cómo agregar otro producto, con o sin lector. Los productos
 *            no van a la vista: ocupaban la pantalla del teléfono (dueño, 27-dic-2026).
 *
 * DEPENDE DE: LineaMadre.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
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
  onAgregarMas: () => void;
}

function BotonAgregar({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <button type="button" tabIndex={-1} onClick={onClick}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-tile text-sm font-semibold text-primary transition-colors hover:bg-light dark:text-dark">
      <Plus size={17} aria-hidden /> {texto}
    </button>
  );
}

export function TicketVenta(props: TicketVentaProps) {
  const { grupos, combos } = props;
  // En teléfono, uno abierto a la vez.
  const [abierto, setAbierto] = useState<string | null>(null);
  const totalItems = grupos.length + combos.length;
  const vacio = totalItems === 0;
  return (
    <section aria-label="Venta actual" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-sheet bg-surface ring-1 ring-line">
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-dark">
          <ShoppingCart size={16} className="text-primary dark:text-dark" aria-hidden /> Venta actual
        </span>
        {!vacio && <span className="tabular rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary dark:text-dark">{totalItems} {totalItems === 1 ? 'producto' : 'productos'}</span>}
      </header>
      {vacio ? (
        <div className="flex flex-col gap-3 p-3.5">
          <p className="text-center text-sm text-muted">Escanee o busque un producto.</p>
          <BotonAgregar texto="Ver productos" onClick={props.onAgregarMas} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-1.5">
          <ul aria-label="Ticket" className="flex flex-col">
            {combos.map((g) => <ComboEnTicket key={g.instancia.no} grupo={g} onQuitar={props.onQuitarCombo} />)}
            {grupos.map((g) => (
              <LineaMadre key={g.producto.productoId} producto={g.producto} lineas={g.lineas}
                abierta={abierto === g.producto.productoId} onAlternar={() => setAbierto((a) => (a === g.producto.productoId ? null : g.producto.productoId))}
                onQuitar={props.onQuitar} onQuitarTodas={props.onQuitarTodas} onSumar={props.onSumar}
                onCambiar={props.onCambiar} onCambiarTodas={props.onCambiarTodas} onPonerCantidad={props.onPonerCantidad} />
            ))}
          </ul>
          <BotonAgregar texto="Agregar otro producto" onClick={props.onAgregarMas} />
        </div>
      )}
    </section>
  );
}
