/**
 * FilaFactura.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una compra registrada en la lista: tipo y número del
 *            documento, proveedor, fechas, total, estado de pago y, si toca,
 *            «Pagar» y la etiqueta «Falta el número».
 *
 * POR QUÉ EXISTE: Lo que se debe se paga desde la misma fila; lo que
 *            quedó sin número se ve en dorado para no olvidarlo.
 *
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { fechaCorta, saldoDe, vencida } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Factura, TipoDocumento } from '@/types/facturas';

interface FilaFacturaProps {
  f: Factura;
  puedeEditar: boolean;
  onPagar: () => void;
  onAnotar: () => void;
  className: string;
}

// Las mismas columnas las usa el encabezado de la tabla en ListaFacturas.
export const COLUMNAS_FACTURA = 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)_8rem_minmax(0,12rem)]';
const ETIQUETA = 'w-fit whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-black';
const TIPO: Record<TipoDocumento, string> = { factura: 'Factura', recibo: 'Recibo', sin_documento: 'Sin documento' };

function Estado({ f }: { f: Factura }) {
  if (f.estadoPago === 'pagada') return <span className={cn(ETIQUETA, 'bg-mint text-mint-ink')}>Pagada</span>;
  if (vencida(f)) return <span className={cn(ETIQUETA, 'bg-gold text-carbon')}>Vencida · {formatCurrency(saldoDe(f))}</span>;
  return <span className={cn(ETIQUETA, 'bg-gold-soft text-gold-ink')}>Debés {formatCurrency(saldoDe(f))}</span>;
}

function Documento({ f, puedeEditar, onAnotar }: Pick<FilaFacturaProps, 'f' | 'puedeEditar' | 'onAnotar'>) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-bold text-muted">{TIPO[f.tipo]}</p>
      {f.sinNumero ? (
        <button type="button" disabled={!puedeEditar} onClick={onAnotar}
          className={cn(ETIQUETA, 'mt-0.5 bg-gold-soft text-gold-ink ring-1 ring-gold enabled:hover:ring-gold-dark')}>Falta el número</button>
      ) : (
        <p className="truncate font-black">{f.numero}</p>
      )}
    </div>
  );
}

export function FilaFactura({ f, puedeEditar, onPagar, onAnotar, className }: FilaFacturaProps) {
  return (
    <li className={cn('grid grid-cols-2 items-center gap-x-4 gap-y-2 rounded-card bg-surface p-4 ring-1 ring-line', COLUMNAS_FACTURA, className)}>
      <Documento f={f} puedeEditar={puedeEditar} onAnotar={onAnotar} />
      <p className="truncate font-extrabold">{f.proveedor}</p>
      <p className="text-sm font-semibold text-muted">
        {fechaCorta(f.fecha)}
        {f.estadoPago !== 'pagada' && f.vence !== f.fecha && <span className="block text-xs">Vence {fechaCorta(f.vence)}</span>}
      </p>
      <p className="font-black lg:text-right">{formatCurrency(f.total)}</p>
      <div className="col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1 lg:justify-end">
        <Estado f={f} />
        {f.estadoPago !== 'pagada' && puedeEditar && (
          <button type="button" onClick={onPagar} className="h-9 rounded-tile bg-fuerte px-3 text-sm font-black text-fuerte-ink hover:bg-fuerte-soft">Pagar</button>
        )}
      </div>
    </li>
  );
}
