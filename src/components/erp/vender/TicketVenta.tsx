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
 * DEPENDE DE: TablaVenta.tsx (pantalla grande), LineaMadre.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts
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
import { TablaVenta } from './TablaVenta';

interface TicketVentaProps extends AccionesTicket {
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[];
  combos: GrupoCombo[];
  // En teléfono el cliente encabeza la venta; en PC va junto al cobro.
  clienteSlot: ReactNode;
  libres: (p: ProductoMadre, varianteId: string) => number;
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
  const { grupos, combos, clienteSlot, onAgregarMas, onQuitarCombo, libres, ...acciones } = props;
  // En teléfono, uno abierto a la vez.
  const [abierto, setAbierto] = useState<string | null>(null);
  const totalItems = grupos.length + combos.length;
  const vacio = totalItems === 0;
  return (
    <section aria-label="Venta actual" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-sheet bg-surface ring-1 ring-line">
      <div className="border-b border-line py-1 pl-4 pr-2 lg:hidden">{clienteSlot}</div>
      {vacio ? (
        <p className="px-4 py-10 text-center text-sm text-muted">Escanee o busque un producto.</p>
      ) : (
        <>
        <TablaVenta grupos={grupos} combos={combos} onQuitarCombo={onQuitarCombo} libres={libres} {...acciones} />
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-1.5 xl:hidden">
          <ul aria-label="Ticket" className="flex flex-col">
            {combos.map((g) => <ComboEnTicket key={g.instancia.no} grupo={g} onQuitar={onQuitarCombo} />)}
            {grupos.map((g) => (
              <LineaMadre key={g.producto.productoId} producto={g.producto} lineas={g.lineas}
                abierta={abierto === g.producto.productoId} onAlternar={() => setAbierto((a) => (a === g.producto.productoId ? null : g.producto.productoId))}
                {...acciones} />
            ))}
          </ul>
          <BotonAgregar onClick={onAgregarMas} />
        </div>
        </>
      )}
    </section>
  );
}
