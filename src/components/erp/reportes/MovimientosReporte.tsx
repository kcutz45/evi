/**
 * MovimientosReporte.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Movimientos de efectivo y bancos del mes: totales por motivo y debajo
 *            el detalle (fecha, cuenta, motivo, nota y monto).
 *
 * POR QUÉ EXISTE: El contador cuadra el dinero que entró y salió; primero
 *            ve el resumen y luego baja al detalle. Solo pinta.
 *
 * DEPENDE DE: lib/reporteContador.ts, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency, formatSignedCurrency } from '@/lib/formatCurrency';
import { nombreMotivo, type ReporteMes } from '@/lib/reporteContador';

const esTraslado = (motivo: string) => motivo === 'traslado';
const monto = (entra: boolean, neutro: boolean) =>
  cn('shrink-0 whitespace-nowrap text-right font-semibold tabular-nums', neutro ? 'text-muted print:text-black/75' : entra && 'text-mint-ink dark:text-mint-dark print:text-black dark:print:text-black');
const cifra = (total: number, entra: boolean, neutro: boolean) => (neutro ? formatCurrency(total) : formatSignedCurrency(total, entra));

export function MovimientosReporte({ dinero, movimientos }: Pick<ReporteMes, 'dinero' | 'movimientos'>) {
  return (
    <section aria-labelledby="movs" className="flex flex-col gap-2">
      <h2 id="movs" className="text-lg font-semibold">Movimientos de efectivo y bancos</h2>
      {movimientos.length === 0 ? (
        <p className="rounded-sheet bg-surface px-6 py-8 text-center text-sm font-medium text-muted shadow-card ring-1 ring-line print:bg-white print:text-black print:ring-black/20">
          Sin movimientos en el mes.
        </p>
      ) : (
        <div className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line print:bg-white print:text-black print:ring-black/20">
          <ul className="flex flex-col divide-y divide-line print:divide-black/15">
            {dinero.map((d) => (
              <li key={`${d.motivo}-${d.entra}`} className="flex items-center justify-between gap-3 py-2 print:break-inside-avoid">
                <p className="min-w-0 font-semibold">{nombreMotivo(d.motivo)}
                  <span className="ml-2 text-xs font-normal text-muted print:text-black/75">{d.cantidad} {d.cantidad === 1 ? 'movimiento' : 'movimientos'}</span>
                </p>
                <p className={monto(d.entra, esTraslado(d.motivo))}>{cifra(d.total, d.entra, esTraslado(d.motivo))}</p>
              </li>
            ))}
          </ul>
          <h3 className="border-t border-line pt-3 text-sm font-semibold text-muted print:border-black/20 print:text-black/75">Detalle</h3>
          <ul className="flex flex-col divide-y divide-line print:divide-black/15">
            {movimientos.map((m, i) => (
              <li key={`${m.fecha}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 py-2 print:break-inside-avoid">
                <p className="truncate text-sm font-semibold">{nombreMotivo(m.motivo)}
                  <span className="block text-xs font-normal text-muted print:text-black/75">{fechaCorta(m.fecha)} · {m.destino ? `${m.cuenta} → ${m.destino}` : m.cuenta}</span>
                </p>
                <p className={cn(monto(m.entra, esTraslado(m.motivo)), 'row-span-2')}>{cifra(m.monto, m.entra, esTraslado(m.motivo))}</p>
                {m.nota && <p className="truncate text-xs font-normal text-muted print:text-black/75">{m.nota}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
