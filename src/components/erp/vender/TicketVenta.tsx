/**
 * TicketVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta principal de «Venta actual» en /vender: lista
 *            editable de combos y productos o, vacía, un renglón que dice
 *            qué hacer.
 *
 * POR QUÉ EXISTE: Aprovecha el alto del panel izquierdo. Se agrega buscando o
 *            escaneando, sin lista de productos (dueño, 28-dic-2026). En teléfono,
 *            «Agregar otro producto» lleva al buscador, que queda arriba.
 *
 * DEPENDE DE: LineaMadre.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { GrupoCombo } from '@/lib/ticketCombo';
import type { AccionesTicket } from './AccionesLinea';
import { ComboEnTicket } from './ComboEnTicket';
import { LineaMadre } from './LineaMadre';

interface TicketVentaProps extends AccionesTicket {
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[];
  combos: GrupoCombo[];
  // En teléfono el cliente encabeza la venta; en PC va junto al cobro.
  clienteSlot: ReactNode;
  onQuitarCombo: (no: number) => void;
  onAgregarMas: () => void;
}

function BotonAgregar({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" tabIndex={-1} onClick={onClick}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-tile text-sm font-semibold text-primary transition-colors hover:bg-light dark:text-dark lg:hidden">
      <Plus size={17} aria-hidden /> Agregar otro producto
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
      <div className="border-b border-line py-1 pl-4 pr-2 lg:hidden">{props.clienteSlot}</div>
      <header className="hidden items-baseline justify-between gap-2 border-b border-line px-4 py-3 lg:flex">
        <span className="text-sm font-semibold text-dark">Venta actual</span>
        {!vacio && <span className="tabular text-xs text-muted">{totalItems} {totalItems === 1 ? 'producto' : 'productos'}</span>}
      </header>
      {vacio ? (
        <p className="px-4 py-10 text-center text-sm text-muted">Escanee o busque un producto.</p>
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
          <BotonAgregar onClick={props.onAgregarMas} />
        </div>
      )}
    </section>
  );
}
