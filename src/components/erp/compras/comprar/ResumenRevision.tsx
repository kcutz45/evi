/**
 * ResumenRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El resumen en dinero: proveedor, total, cuánto se paga hoy, cuánto queda y el botón que guarda.
 *
 * POR QUÉ EXISTE: «El resumen de la compra no lo logro entender» (dueño, 29-dic-2026): repetía los productos y no decía qué se paga.
 *
 * DEPENDE DE: CifraTabla, lib/compraDirecta.ts
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
import { ArrowLeft } from 'lucide-react';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { textoDiaLargo } from '@/lib/calendarioPedidos';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { formatCurrency } from '@/lib/formatCurrency';
import { CifraTabla } from '../../CifraTabla';

export interface PieRevisionProps { total: number; textoGuardar: string; enviando: boolean; onGuardar: () => void; onAtras?: () => void }

function Botones({ textoGuardar, enviando, onGuardar, onAtras }: Omit<PieRevisionProps, 'total'>) {
  return (
    <div className="flex items-center gap-2 flex-1 justify-end lg:flex-none lg:justify-start">
      {onAtras && (
        <button type="button" onClick={onAtras} aria-label="Volver a los productos"
          className="grid size-12 flex-none place-items-center rounded-tile bg-light text-dark ring-1 ring-line hover:ring-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={18} aria-hidden /></button>
      )}
      <button type="button" onClick={onGuardar} disabled={enviando}
        className="inline-flex min-h-12 items-center justify-center rounded-tile bg-primary px-4 text-center text-sm font-semibold leading-tight text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-60 lg:flex-1">
        {enviando ? 'Guardando…' : textoGuardar}
      </button>
    </div>
  );
}

/** En teléfono y tableta: el total y el botón, siempre a la vista. */
export function PieRevision({ total, ...p }: PieRevisionProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 shadow-float lg:hidden">
      <p className="flex-none"><span className="block text-xs text-muted">Total</span><span className="tabular block whitespace-nowrap text-lg font-semibold text-dark">{formatCurrency(total)}</span></p>
      <Botones {...p} />
    </div>
  );
}

function Monto({ texto, detalle, monto, fuerte }: { texto: string; detalle?: string; monto: number; fuerte?: boolean }) {
  return (
    <div className={fuerte ? 'font-semibold text-dark' : 'text-muted'}>
      <div className="flex items-baseline justify-between gap-3"><dt>{texto}</dt><dd className="flex-none text-dark"><CifraTabla monto={monto} /></dd></div>
      {detalle && <dd className="text-xs font-normal text-muted">{detalle}</dd>}
    </div>
  );
}

// Cuánto sale hoy y de dónde; cuánto queda y para cuándo.
function Pago({ c, total }: { c: FormaCompraDirecta; total: number }) {
  const hoy = pagoDeHoy(c.doc, total);
  const cuenta = c.cuentas.data.find((x) => x.id === c.pago.cuentaId)?.nombre;
  return (
    <dl className="flex flex-col gap-2.5 border-t border-line pt-3 text-sm">
      <Monto fuerte texto="Se paga hoy" monto={hoy} detalle={hoy > 0 && cuenta ? `Desde ${cuenta}` : undefined} />
      <Monto fuerte texto="Queda pendiente" monto={Math.max(0, total - hoy)} detalle={c.doc.modalidad !== 'contado' && c.doc.vence ? `Vence el ${textoDiaLargo(c.doc.vence)}` : undefined} />
    </dl>
  );
}

interface ResumenRevisionProps extends PieRevisionProps { titulo: string; proveedor?: string; productos: number; compra?: FormaCompraDirecta | null }

export function ResumenRevision({ titulo, proveedor, productos, compra, ...pie }: ResumenRevisionProps) {
  // El total del documento se puede corregir a mano.
  const diferencia = compra && productos > 0 ? Math.round((pie.total - productos) * 100) / 100 : 0;
  return (
    <aside aria-label={titulo} className="flex min-w-0 flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line lg:sticky lg:top-4">
      <div>
        <h2 className="text-sm text-muted">{titulo}</h2>
        <p className="break-words text-lg font-semibold leading-tight tracking-tight text-dark">{proveedor}</p>
      </div>
      {diferencia !== 0 && (
        <dl className="flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
          <Monto texto="Suma de productos" monto={productos} />
          <Monto texto="Diferencia con el documento" monto={diferencia} />
        </dl>
      )}
      <div className="border-t border-line pt-3">
        <p className="flex items-baseline justify-between gap-3"><span className="font-semibold">Total</span><span className="tabular whitespace-nowrap text-2xl font-semibold tracking-tight">{formatCurrency(pie.total)}</span></p>
      </div>
      {compra && <Pago c={compra} total={pie.total} />}
      <div className="hidden lg:block"><Botones textoGuardar={pie.textoGuardar} enviando={pie.enviando} onGuardar={pie.onGuardar} onAtras={pie.onAtras} /></div>
    </aside>
  );
}
