/**
 * TablaVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La venta como tabla en pantalla grande: encabezados y una fila por
 *            presentación.
 *
 * POR QUÉ EXISTE: En pantallas anchas, fardos y unidades juntos en dos renglones se
 *            hacían confusos (clientes, 28-dic-2026). En teléfono y tableta sigue
 *            LineaMadre.tsx.
 *
 * DEPENDE DE: FilaTabla.tsx, ComboEnTicket.tsx, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/TicketVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { cn } from '@/lib/cn';
import { porPresentacion, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import type { GrupoCombo } from '@/lib/ticketCombo';
import type { AccionesTicket } from './AccionesLinea';
import { ComboEnTicket } from './ComboEnTicket';
import { COLUMNAS_VENTA, FilaTabla } from './FilaTabla';

interface TablaVentaProps extends AccionesTicket {
  grupos: { producto: ProductoMadre; lineas: LineaCobro[] }[];
  combos: GrupoCombo[];
  onQuitarCombo: (no: number) => void;
  // Unidades que quedan libres de un sabor, sin contar lo que ya va en el ticket.
  libres: (p: ProductoMadre, varianteId: string) => number;
}

const libresDe = (l: LineaCobro, libres: TablaVentaProps['libres']) =>
  Object.keys(l.sabores).reduce((a, v) => a + libres(l.producto, v), 0);

export function TablaVenta({ grupos, combos, onQuitarCombo, libres, ...acciones }: TablaVentaProps) {
  return (
    <div className="hidden min-h-0 flex-1 flex-col xl:flex">
      <div aria-hidden className={cn(COLUMNAS_VENTA, 'border-b border-line bg-light px-5 py-2.5 text-xs font-medium text-muted')}>
        <span className="text-center">Cantidad</span><span>Descripción</span><span className="text-right">Precio</span><span className="text-right">Total</span><span />
      </div>
      <ul aria-label="Productos de la venta" className="min-h-0 flex-1 overflow-y-auto px-5">
        {combos.map((g) => <ComboEnTicket key={g.instancia.no} grupo={g} onQuitar={onQuitarCombo} />)}
        {grupos.flatMap((g) => porPresentacion(g.lineas).map((l, i) => (
          <FilaTabla key={`${g.producto.productoId}:${l.presentacion.id}:${i}`} linea={l} libres={libresDe(l, libres)} {...acciones} />
        )))}
      </ul>
    </div>
  );
}
