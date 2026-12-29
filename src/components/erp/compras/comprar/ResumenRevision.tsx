/**
 * ResumenRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El resumen de la compra al lado de las tarjetas: proveedor, productos, total y el botón que guarda.
 *
 * POR QUÉ EXISTE: Al cambiar de paso, el ticket se convierte en resumen y no se pierde de vista (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/recepcion.ts, CifraTabla
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
import { ArrowLeft, Pencil } from 'lucide-react';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { CifraTabla } from '../../CifraTabla';

const cuanto = (l: { cantidad: string; presentacionId: string }, p: Producto) =>
  `${l.cantidad} ${enPlural(Number(l.cantidad) || 0, nombrePresentable(presentacionDe(l, p)?.nombre ?? '')).toLowerCase()}`;

function Renglon({ l, porId }: { l: LineaRecepcion; porId: Map<string, Producto> }) {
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

export interface PieRevisionProps { total: number; textoGuardar: string; enviando: boolean; onGuardar: () => void; onAtras?: () => void }

function Botones({ textoGuardar, enviando, onGuardar, onAtras }: Omit<PieRevisionProps, 'total'>) {
  return (
    <div className="flex items-center gap-2 flex-1 justify-end lg:flex-none lg:justify-start">
      {onAtras && (
        <button type="button" onClick={onAtras} aria-label="Volver a los productos"
          className="grid size-12 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={18} aria-hidden /></button>
      )}
      <button type="button" onClick={onGuardar} disabled={enviando}
        className="inline-flex min-h-12 items-center justify-center rounded-tile bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 lg:flex-1">
        {enviando ? 'Guardando…' : textoGuardar}
      </button>
    </div>
  );
}

/** En teléfono y tableta: el total y el botón, siempre a la vista. */
export function PieRevision({ total, ...p }: PieRevisionProps) {
  return (
    <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 rounded-card bg-surface/95 px-4 py-3 shadow-float ring-1 ring-line backdrop-blur lg:hidden">
      <p className="flex-none"><span className="block text-xs text-muted">Total</span><span className="tabular block whitespace-nowrap text-lg font-semibold text-dark">{formatCurrency(total)}</span></p>
      <Botones {...p} />
    </div>
  );
}

interface ResumenRevisionProps extends PieRevisionProps { titulo: string; proveedor?: string; forma: FormaLineas; porId: Map<string, Producto>; onEditar?: () => void }

export function ResumenRevision({ titulo, proveedor, forma, porId, onEditar, ...pie }: ResumenRevisionProps) {
  const n = forma.lineas.length;
  return (
    <aside aria-label={titulo} className="flex min-w-0 flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line lg:sticky lg:top-4 lg:max-h-[calc(100dvh-8.5rem)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm text-muted">{titulo}</h2>
          <p className="break-words text-lg font-semibold leading-tight tracking-tight text-dark">{proveedor}</p>
        </div>
        {onEditar && n > 0 && (
          <button type="button" onClick={onEditar} className="-mr-2 -mt-2 inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark"><Pencil size={14} aria-hidden /> Editar</button>
        )}
      </div>
      {n > 0 && <ul aria-label="Productos de la compra" className="divide-y divide-line border-y border-line lg:-mr-2 lg:min-h-0 lg:overflow-y-auto lg:pr-2">{forma.lineas.map((l) => <Renglon key={l.clave} l={l} porId={porId} />)}</ul>}
      <div className="hidden flex-col gap-3 lg:flex">
        <p className="flex items-baseline justify-between gap-3"><span className="font-semibold">Total</span><span className="tabular text-2xl font-semibold tracking-tight">{formatCurrency(pie.total)}</span></p>
        <Botones textoGuardar={pie.textoGuardar} enviando={pie.enviando} onGuardar={pie.onGuardar} onAtras={pie.onAtras} />
      </div>
    </aside>
  );
}
