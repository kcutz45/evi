/**
 * FilaFactura.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una compra registrada como tarjeta: proveedor (con su
 *            inicial), tipo y número del papel, fecha, cuándo vence en
 *            palabras («Vence en 5 días»), total, lo que falta pagar y
 *            las acciones «Pagar», «Anular» y «Falta el número».
 *
 * POR QUÉ EXISTE: En la tabla el proveedor y el documento se cortaban
 *            («Distribuid…») y «Anular» pesaba igual que «Pagar». Ahora
 *            se lee completo; lo que se debe va en dorado y Anular es
 *            secundario. Solo pinta.
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/registradas/TablaCompras.tsx
 * ---------------------------------------------------------------
 */
import { FileText } from 'lucide-react';
import { cn } from '@/lib/cn';
import { fechaCorta, saldoDe, textoVence, vencida } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Factura, TipoDocumento } from '@/types/facturas';

interface FilaFacturaProps {
  f: Factura;
  puedeEditar: boolean;
  puedeAnular: boolean;
  onPagar: () => void;
  onAnotar: () => void;
  onAnular: () => void;
  className: string;
}

const ETIQUETA = 'w-fit whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium';
const TIPO: Record<TipoDocumento, string> = { factura: 'Factura', recibo: 'Recibo', sin_documento: 'Sin documento' };

function Estado({ f }: { f: Factura }) {
  if (f.estadoPago === 'pagada') return <span className={cn(ETIQUETA, 'bg-mint-soft text-mint-ink dark:text-mint-dark')}>Pagada</span>;
  const abono = f.pagado > 0 ? ` · abonaste ${formatCurrency(f.pagado)}` : '';
  return <span className={cn(ETIQUETA, vencida(f) ? 'bg-gold text-carbon' : 'bg-gold-soft text-gold-ink')}>Debés {formatCurrency(saldoDe(f))}{abono}</span>;
}

// «Factura A1B2-123 · 03/12/2026» y, si se debe, cuándo vence.
function Papel({ f, puedeEditar, onAnotar }: Pick<FilaFacturaProps, 'f' | 'puedeEditar' | 'onAnotar'>) {
  const vence = textoVence(f);
  const textoPapel = f.tipo === 'factura' ? `${TIPO[f.tipo]} ${f.numero}` : f.numero;
  return (
    <div className="flex flex-col gap-0.5 text-sm font-normal text-muted">
      <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <FileText size={14} className="flex-none" aria-hidden />
        {f.sinNumero ? (
          <button type="button" disabled={!puedeEditar} onClick={onAnotar}
            className={cn(ETIQUETA, 'min-h-11 bg-gold-soft text-gold-ink ring-1 ring-gold enabled:hover:ring-gold-dark lg:min-h-0')}>{TIPO[f.tipo]} · falta el número</button>
        ) : <span className="font-medium text-dark">{textoPapel}</span>}
        <span>· {fechaCorta(f.fecha)}</span>
      </span>
      {vence && <span className={cn('text-xs font-medium', vencida(f) ? 'text-gold-ink' : 'text-muted')}>{vence} ({fechaCorta(f.vence)})</span>}
    </div>
  );
}

export function FilaFactura({ f, puedeEditar, puedeAnular, onPagar, onAnotar, onAnular, className }: FilaFacturaProps) {
  const debe = f.estadoPago !== 'pagada';
  return (
    <li className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card bg-surface p-4 shadow-card ring-1',
      vencida(f) ? 'ring-gold' : 'ring-line', className)}>
      <span className={cn('grid h-11 w-11 flex-none place-items-center rounded-full text-lg font-semibold',
        debe ? 'bg-gold-soft text-gold-ink' : 'bg-primary-soft text-primary')} aria-hidden>
        {f.proveedor.charAt(0).toUpperCase() || '?'}
      </span>
      <div className="min-w-[12rem] flex-1">
        <p className="font-semibold leading-tight">{f.proveedor}</p>
        <Papel f={f} puedeEditar={puedeEditar} onAnotar={onAnotar} />
      </div>
      <div className="flex flex-col items-start gap-1 sm:items-end">
        <p className="tabular whitespace-nowrap text-lg font-semibold">{formatCurrency(f.total)}</p>
        <Estado f={f} />
      </div>
      <div className="ml-auto flex flex-wrap justify-end gap-2">
        {puedeAnular && (
          <button type="button" onClick={onAnular} aria-label={`Anular la compra ${f.numero} de ${f.proveedor}`}
            className="min-h-11 rounded-tile px-3 text-sm font-medium text-muted hover:bg-light hover:text-dark lg:h-10 lg:min-h-0">Anular</button>
        )}
        {debe && puedeEditar && (
          <button type="button" onClick={onPagar} className="min-h-11 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">Pagar</button>
        )}
      </div>
    </li>
  );
}
