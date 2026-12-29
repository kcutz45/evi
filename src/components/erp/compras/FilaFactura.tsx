/**
 * FilaFactura.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una compra del historial: fila densa en PC y dos líneas en celular, con «⋯» para sus acciones.
 *
 * POR QUÉ EXISTE: Ronda 15 (punto 82). Solo dice si fue pagada o a crédito. La deuda y sus pagos viven aparte, en «Créditos activos» (docs/PROPUESTA_COMPRAS.md).
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, lib/formatCurrency.ts,
 *             registradas/MenuFilaFactura.tsx
 * USADO EN:   components/erp/compras/registradas/TablaCompras.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { debeDe, fechaCorta } from '@/lib/comprasRegistradas';
import type { Factura, TipoDocumento } from '@/types/facturas';
import { CifraTabla } from '../CifraTabla';
import { MenuFilaFactura } from './registradas/MenuFilaFactura';

export const COLUMNAS_FACTURA =
  'lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.3fr)_5.5rem_7rem_7.5rem_3rem]';

interface FilaFacturaProps {
  f: Factura;
  puedeEditar: boolean;
  puedeAnular: boolean;
  // Lleva a la cuenta del proveedor; sin permiso de pagar no sale.
  onVerDeuda?: () => void;
  onAnotar: () => void;
  onAnular: () => void;
  className?: string;
}

const ETIQUETA = 'inline-flex w-fit max-w-full items-center rounded-full px-2 py-0.5 text-xs font-medium leading-snug lg:whitespace-nowrap';
const TIPO: Record<TipoDocumento, string> = { factura: 'Factura', recibo: 'Recibo', sin_documento: 'Sin documento' };

function textoPapel(f: Factura): string {
  return f.tipo === 'factura' ? `${TIPO[f.tipo]} ${f.numero}` : f.numero;
}

// Cuánto debe y cuándo vence se ve solo en «Créditos activos»: aquí no se repite.
function EstadoInline({ f }: { f: Factura }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      {debeDe(f)
        ? <span className={cn(ETIQUETA, 'bg-light text-muted ring-1 ring-line')}>A crédito</span>
        : <span className={cn(ETIQUETA, 'bg-mint-soft text-mint-ink dark:text-mint-dark')}>Pagada</span>}
      {f.porRecibir && <span className={cn(ETIQUETA, 'bg-primary-soft text-primary dark:text-dark')}>Por recibir</span>}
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

function AccionesFila({ f, puedeEditar, puedeAnular, onVerDeuda, onAnotar, onAnular }: Omit<FilaFacturaProps, 'className'>) {
  return (
    <div className="flex flex-none items-center justify-end">
      <MenuFilaFactura etiqueta={`${f.numero} de ${f.proveedor}`} puedeAnotar={f.sinNumero && puedeEditar} puedeAnular={puedeAnular}
        onAnotar={onAnotar} onAnular={onAnular} onVerDeuda={debeDe(f) ? onVerDeuda : undefined} />
    </div>
  );
}

export function FilaFactura(props: FilaFacturaProps) {
  const { f, className = '' } = props;
  return (
    <li className={cn('relative bg-surface px-3 py-2 transition-colors hover:bg-light/50 focus-within:z-30 last:rounded-b-card lg:px-3.5 lg:py-2', className)}>
      {/* PC: una fila densa alineada con COLUMNAS_FACTURA */}
      <div className={cn('hidden items-center gap-x-3 lg:grid', COLUMNAS_FACTURA)}>
        <p className="truncate text-sm font-semibold text-dark" title={f.proveedor}>{f.proveedor}</p>
        <div className="min-w-0 truncate"><Documento f={f} puedeEditar={props.puedeEditar} onAnotar={props.onAnotar} /></div>
        <span className="whitespace-nowrap text-xs text-muted">{fechaCorta(f.fecha)}</span>
        <div className="text-sm font-semibold text-dark">
          <CifraTabla monto={f.total} />
        </div>
        <div className="min-w-0"><EstadoInline f={f} /></div>
        <AccionesFila f={f} puedeEditar={props.puedeEditar} puedeAnular={props.puedeAnular} onVerDeuda={props.onVerDeuda} onAnotar={props.onAnotar} onAnular={props.onAnular} />
      </div>
      {/* Celular y tablet: máximo dos líneas, sin círculo de inicial */}
      <div className="flex flex-col gap-0.5 lg:hidden">
        <div className="flex items-baseline justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold text-dark">{f.proveedor}</p>
          <p className="flex-none text-sm font-semibold text-dark"><CifraTabla monto={f.total} /></p>
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
            <span className="truncate">{f.sinNumero ? `${TIPO[f.tipo]} sin número` : textoPapel(f)} · {fechaCorta(f.fecha)}</span>
            <EstadoInline f={f} />
          </div>
          <AccionesFila f={f} puedeEditar={props.puedeEditar} puedeAnular={props.puedeAnular} onVerDeuda={props.onVerDeuda} onAnotar={props.onAnotar} onAnular={props.onAnular} />
        </div>
      </div>
    </li>
  );
}
