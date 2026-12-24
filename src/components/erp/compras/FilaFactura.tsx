/**
 * FilaFactura.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una compra registrada en formato compacto: fila de tabla
 *            densa en PC (proveedor, documento, fecha, total, estado y
 *            acciones) y máximo dos líneas en celular, sin círculo inicial.
 *
 * POR QUÉ EXISTE: Ronda 15 (punto 82): antes cada compra era una tarjeta
 *            alta y apenas cabían 4–6 en 1280×800. Ahora la deuda resalta,
 *            las pagadas son discretas y «Anular» va uniforme en «⋯».
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, lib/formatCurrency.ts,
 *             registradas/MenuFilaFactura.tsx
 * USADO EN:   components/erp/compras/registradas/TablaCompras.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { fechaCorta, saldoDe, textoVence, vencida } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Factura, TipoDocumento } from '@/types/facturas';
import { CifraTabla } from '../CifraTabla';
import { MenuFilaFactura } from './registradas/MenuFilaFactura';

export const COLUMNAS_FACTURA =
  'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.3fr)_5.5rem_6.25rem_minmax(0,1.5fr)_6.25rem]';

interface FilaFacturaProps {
  f: Factura;
  puedeEditar: boolean;
  puedeAnular: boolean;
  onPagar: () => void;
  onAnotar: () => void;
  onAnular: () => void;
  className?: string;
}

const ETIQUETA = 'inline-flex w-fit max-w-full items-center rounded-full px-2 py-0.5 text-xs font-medium leading-snug lg:whitespace-nowrap';
const TIPO: Record<TipoDocumento, string> = { factura: 'Factura', recibo: 'Recibo', sin_documento: 'Sin documento' };

function textoPapel(f: Factura): string {
  return f.tipo === 'factura' ? `${TIPO[f.tipo]} ${f.numero}` : f.numero;
}

function EstadoInline({ f }: { f: Factura }) {
  if (f.estadoPago === 'pagada') {
    return <span className={cn(ETIQUETA, 'bg-mint-soft text-mint-ink dark:text-mint-dark')}>Pagada</span>;
  }
  const abono = f.pagado > 0 ? ` · abonaste ${formatCurrency(f.pagado)}` : '';
  const vence = textoVence(f);
  const tono = vencida(f) ? 'bg-gold text-carbon' : 'bg-gold-soft text-gold-ink';
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className={cn(ETIQUETA, tono)}>Debés {formatCurrency(saldoDe(f))}{abono}</span>
      {vence && <span className={cn('whitespace-nowrap text-xs', vencida(f) ? 'font-medium text-gold-ink' : 'text-muted')}>{vence}</span>}
    </span>
  );
}

function Documento({ f, puedeEditar, onAnotar }: Pick<FilaFacturaProps, 'f' | 'puedeEditar' | 'onAnotar'>) {
  if (f.sinNumero) {
    return (
      <button
        type="button"
        disabled={!puedeEditar}
        onClick={onAnotar}
        className={cn(ETIQUETA, 'min-h-11 bg-gold-soft text-gold-ink ring-1 ring-gold enabled:hover:ring-gold-dark lg:min-h-0')}
      >
        {TIPO[f.tipo]} · falta número
      </button>
    );
  }
  return <span className="truncate text-sm font-medium text-dark" title={textoPapel(f)}>{textoPapel(f)}</span>;
}

function AccionesFila({ f, puedeEditar, puedeAnular, onPagar, onAnotar, onAnular }: Omit<FilaFacturaProps, 'className'>) {
  const debe = f.estadoPago !== 'pagada';
  return (
    <div className="flex flex-none items-center justify-end gap-1">
      {debe && puedeEditar && (
        <button
          type="button"
          onClick={onPagar}
          className="inline-flex min-h-11 items-center rounded-tile bg-fuerte px-3 text-xs font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-8 lg:min-h-0"
        >
          Pagar
        </button>
      )}
      <MenuFilaFactura
        etiqueta={`${f.numero} de ${f.proveedor}`}
        puedeAnotar={f.sinNumero && puedeEditar}
        puedeAnular={puedeAnular}
        onAnotar={onAnotar}
        onAnular={onAnular}
      />
    </div>
  );
}

export function FilaFactura(props: FilaFacturaProps) {
  const { f, className = '' } = props;
  const debe = f.estadoPago !== 'pagada';
  const fondo = vencida(f) ? 'bg-gold-soft/30' : 'bg-surface';
  return (
    <li className={cn('relative px-3 py-2 transition-colors hover:bg-light/50 focus-within:z-30 last:rounded-b-card lg:px-3.5 lg:py-2', fondo, className)}>
      {/* PC: una fila densa alineada con COLUMNAS_FACTURA */}
      <div className={cn('hidden items-center gap-x-3 lg:grid', COLUMNAS_FACTURA)}>
        <p className={cn('truncate text-sm', debe ? 'font-semibold text-dark' : 'font-medium text-dark/85')} title={f.proveedor}>{f.proveedor}</p>
        <div className="min-w-0 truncate"><Documento f={f} puedeEditar={props.puedeEditar} onAnotar={props.onAnotar} /></div>
        <span className="whitespace-nowrap text-xs text-muted">{fechaCorta(f.fecha)}</span>
        <div className={cn('text-sm', debe ? 'font-semibold text-dark' : 'font-medium text-muted')}>
          <CifraTabla monto={f.total} />
        </div>
        <div className="min-w-0"><EstadoInline f={f} /></div>
        <AccionesFila f={f} puedeEditar={props.puedeEditar} puedeAnular={props.puedeAnular} onPagar={props.onPagar} onAnotar={props.onAnotar} onAnular={props.onAnular} />
      </div>
      {/* Celular y tablet: máximo dos líneas, sin círculo de inicial */}
      <div className="flex flex-col gap-0.5 lg:hidden">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cn('min-w-0 truncate text-sm', debe ? 'font-semibold text-dark' : 'font-medium text-dark/90')}>{f.proveedor}</p>
          <p className={cn('tabular flex-none whitespace-nowrap text-sm', debe ? 'font-semibold text-dark' : 'font-medium text-muted')}>{formatCurrency(f.total)}</p>
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
            <span className="truncate">{f.sinNumero ? `${TIPO[f.tipo]} sin número` : textoPapel(f)} · {fechaCorta(f.fecha)}</span>
            <EstadoInline f={f} />
          </div>
          <AccionesFila f={f} puedeEditar={props.puedeEditar} puedeAnular={props.puedeAnular} onPagar={props.onPagar} onAnotar={props.onAnotar} onAnular={props.onAnular} />
        </div>
      </div>
    </li>
  );
}
