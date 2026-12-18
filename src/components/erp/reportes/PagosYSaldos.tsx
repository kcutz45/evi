/**
 * PagosYSaldos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pagos a proveedores del mes y saldos de cada cuenta al
 *            cierre del mes.
 *
 * POR QUÉ EXISTE: Completan el reporte: con qué se pagó y cuánto quedó
 *            en cada cuenta. Solo pintan.
 *
 * DEPENDE DE: lib/reporteContador.ts, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { VacioErp } from '@/components/erp/VacioErp';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ReporteMes } from '@/lib/reporteContador';

export function PagosProveedores({ pagos }: Pick<ReporteMes, 'pagos'>) {
  return (
    <section aria-labelledby="pagos" className="flex flex-col gap-2">
      <h2 id="pagos" className="text-lg font-semibold">Pagos a proveedores</h2>
      {pagos.length === 0 ? (
        <VacioErp compacto mensaje="Este mes no se pagó a ningún proveedor." />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card bg-surface px-4 ring-1 ring-line print:divide-black/15 print:bg-white print:text-black print:ring-black/20">
          {pagos.map((p, i) => (
            <li key={`${p.fecha}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2.5 print:break-inside-avoid">
              <p className="truncate font-semibold">{p.proveedor}</p>
              <p className="shrink-0 whitespace-nowrap text-right font-semibold tabular-nums">{formatCurrency(p.monto)}</p>
              <p className="col-span-2 truncate text-xs font-normal text-muted print:text-black/75">
                {fechaCorta(p.fecha)} · {p.cuenta} · {p.metodo}{p.referencia ? ` · Ref. ${p.referencia}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function SaldosCierre({ saldos }: Pick<ReporteMes, 'saldos'>) {
  return (
    <section aria-labelledby="saldos" className="flex flex-col gap-2">
      <h2 id="saldos" className="text-lg font-semibold">Saldos al cierre</h2>
      {saldos.length === 0 ? (
        <VacioErp compacto mensaje="No hay cuentas de dinero." />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card bg-surface px-4 ring-1 ring-line print:divide-black/15 print:bg-white print:text-black print:ring-black/20">
          {saldos.map((s) => (
            <li key={`${s.cuenta}-${s.tipo}`} className="flex items-center justify-between gap-3 py-2.5 print:break-inside-avoid">
              <p className="min-w-0 truncate font-semibold">{s.cuenta}
                {s.archivada && <span className="ml-2 rounded-full bg-light px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-line print:bg-white print:text-black/75 print:ring-black/25">Archivada</span>}
              </p>
              <p className="shrink-0 whitespace-nowrap font-semibold tabular-nums">{formatCurrency(s.saldo)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
