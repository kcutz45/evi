/**
 * ListaRegistro.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las ventas del día, una por renglón: hora, comprobante,
 *            cliente, quién vendió, forma de pago y total.
 *
 * POR QUÉ EXISTE: Se lee como un cuaderno de ventas. En teléfono el renglón
 *            se acomoda en dos líneas. Al tocarlo se abre el detalle.
 *
 * DEPENDE DE: lib/registroVentas.ts, lib/dates.ts, lib/formatCurrency.ts
 * USADO EN:   ./RegistroVentas.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoPago, type VentaRegistrada } from '@/lib/registroVentas';

const CON_VENDEDOR = 'lg:grid-cols-[6rem_8rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_8rem_1rem]';
const SIN_VENDEDOR = 'lg:grid-cols-[6rem_8rem_minmax(0,1.4fr)_minmax(0,1fr)_8rem_1rem]';

function Marca({ v }: { v: VentaRegistrada }) {
  if (v.estado === 'anulada') return <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-ink">Anulada</span>;
  if (v.saldo <= 0) return null;
  return <span className="rounded-full bg-lila-soft px-2 py-0.5 text-xs font-semibold text-lila-ink">Debe {formatCurrency(v.saldo)}</span>;
}

function Renglon({ v, vendio, columnas, onAbrir }: { v: VentaRegistrada; vendio: string | null; columnas: string; onAbrir: () => void }) {
  const anulada = v.estado === 'anulada';
  return (
    <li>
      <button type="button" onClick={onAbrir} aria-label={`Ver ${v.numero ?? 'venta'}, ${v.clienteNombre}, ${formatCurrency(v.total)}`}
        className={cn('grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3 text-left text-sm transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary', columnas)}>
        <span className="order-3 text-xs text-muted lg:order-1 lg:text-sm">{horaGT(v.hora)} <span className="tabular lg:hidden">· {v.numero}</span></span>
        <span className="tabular hidden text-muted lg:order-2 lg:block">{v.numero}</span>
        <span className="order-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-dark lg:order-3">
          <span className="min-w-0 break-words">{v.clienteNombre}</span><Marca v={v} />
        </span>
        {vendio !== null && <span className="hidden truncate text-muted lg:order-4 lg:block">{vendio}</span>}
        <span className="order-4 text-right text-xs text-muted lg:order-5 lg:text-left lg:text-sm">{textoPago(v)}</span>
        <span className={cn('order-2 font-semibold text-dark lg:order-6', anulada && 'text-muted line-through')}><CifraTabla monto={v.total} /></span>
        <ChevronRight size={16} className="hidden text-muted-faint lg:order-7 lg:block" aria-hidden />
      </button>
    </li>
  );
}

interface ListaRegistroProps { ventas: VentaRegistrada[]; vendedores: ReadonlyMap<string, string>; onAbrir: (v: VentaRegistrada) => void }

export function ListaRegistro({ ventas, vendedores, onAbrir }: ListaRegistroProps) {
  // Solo el Dueño recibe los nombres del equipo.
  const conVendedor = vendedores.size > 0;
  const columnas = conVendedor ? CON_VENDEDOR : SIN_VENDEDOR;
  return (
    <div className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div aria-hidden className={cn('hidden gap-x-3 border-b border-line bg-light px-4 py-2.5 text-xs font-medium text-muted lg:grid', columnas)}>
        <span>Hora</span><span>Comprobante</span><span>Cliente</span>{conVendedor && <span>Vendió</span>}<span>Pago</span><span className="text-right">Total</span><span />
      </div>
      <ul className="divide-y divide-line">
        {ventas.map((v) => (
          <Renglon key={v.id} v={v} columnas={columnas} onAbrir={() => onAbrir(v)}
            vendio={conVendedor ? vendedores.get(v.vendioId ?? '') ?? '—' : null} />
        ))}
      </ul>
    </div>
  );
}
