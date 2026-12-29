/**
 * RenglonesVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las presentaciones de un mismo producto, una por renglón: cantidad y precio
 *            a la izquierda, su monto en columna a la derecha.
 *
 * POR QUÉ EXISTE: En una sola frase («5 fardos, Q88.00 por fardo = Q440.00») todo se leía junto
 *            (dueño, 28-dic-2026).
 *
 * DEPENDE DE: lib/textoVenta.ts, lib/formatCurrency.ts
 * USADO EN:   Ticket80mm, VistaTicketPantalla, HojaDetalleVenta, MiniResumenVenta, HojaResumenVenta
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { formatCurrency } from '@/lib/formatCurrency';
import type { RenglonVenta } from '@/lib/textoVenta';

// Va con <span>: también se usa dentro de un botón.
export function RenglonesVenta({ renglones }: { renglones: RenglonVenta[] }) {
  return (
    <span className="mt-1 flex flex-col gap-1">
      {renglones.map((r, i) => (
        <span key={i} className="block">
          <span className="flex items-baseline justify-between gap-3">
            <span className="tabular min-w-0 break-words">{r.texto}</span>
            {r.monto !== null && <span className="flex-none"><CifraTabla monto={r.monto} ancho="min-w-[4.5rem]" /></span>}
          </span>
          {r.detalles.map((d) => <span key={d} className="block break-words pl-2.5 opacity-80">{d}</span>)}
        </span>
      ))}
    </span>
  );
}
