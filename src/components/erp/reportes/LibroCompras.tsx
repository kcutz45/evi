/**
 * LibroCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tabla del libro de compras del mes con su fila de totales;
 *            marca con "Falta papel" las que no tienen su documento y con
 *            "Sin IVA" las facturas que no dan crédito fiscal.
 *
 * POR QUÉ EXISTE: Es lo que el contador revisa línea por línea para el
 *            crédito fiscal. En PC entra completa sin cortar IVA; en
 *            tablet indica desplazamiento lateral si hay desborde real
 *            y en celular usa tarjetas.
 *
 * DEPENDE DE: hooks/useDesbordeDerecho.ts, lib/reporteContador.ts,
 *             lib/comprasRegistradas.ts, lib/cn.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef } from 'react';
import { VacioErp } from '@/components/erp/VacioErp';
import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { facturaSinIva, TEXTO_DOCUMENTO, totalesCompras, type CompraReporte } from '@/lib/reporteContador';
import { CifraTabla } from '../CifraTabla';

const TH = 'px-2 py-2 text-xs font-medium uppercase tracking-wide text-muted xl:px-3 print:text-black/75';
const CEL = 'px-2 py-2.5 xl:px-3';
const COLUMNAS = ['Fecha', 'Documento', 'Serie y número', 'NIT', 'Proveedor', 'Base', 'IVA', 'Total'];
const DERECHA = ['Base', 'IVA', 'Total'];
const CHIP = 'ml-1.5 inline-block rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink ring-1 ring-gold print:bg-white print:text-black print:ring-black/30';
const AYUDA_SIN_IVA = 'Esta factura no da crédito de IVA: revise si el proveedor es pequeño contribuyente.';

function ChipSinIva({ onCorregir }: { onCorregir?: () => void }) {
  if (!onCorregir) return <span title={AYUDA_SIN_IVA} className={CHIP}>Sin IVA</span>;
  return (
    <button type="button" onClick={onCorregir} title={AYUDA_SIN_IVA}
      className={`${CHIP} min-h-11 hover:bg-gold hover:text-carbon lg:min-h-8 print:min-h-0`}>
      Sin IVA<span className="print:hidden"> · Corregir</span>
    </button>
  );
}

function FilaCompra({ c, onCorregir }: { c: CompraReporte; onCorregir?: (c: CompraReporte) => void }) {
  return (
    <tr className="print:break-inside-avoid">
      <td className={`${CEL} whitespace-nowrap font-normal text-muted print:text-black/75`}>{fechaCorta(c.fecha)}</td>
      <td className={`${CEL} whitespace-nowrap font-medium`}>{TEXTO_DOCUMENTO[c.tipo]}</td>
      <td className={`${CEL} min-w-0 font-normal`}>
        <span>{[c.serie, c.numero].filter(Boolean).join(' ') || '—'}</span>
        {c.pendiente_papel && <span className={CHIP}>Falta comprobante</span>}
        {facturaSinIva(c) && <ChipSinIva onCorregir={onCorregir ? () => onCorregir(c) : undefined} />}
      </td>
      <td className={`${CEL} whitespace-nowrap font-mono font-normal text-muted print:text-black/75`}>{c.nit ?? '—'}</td>
      <td className={`${CEL} min-w-0 font-semibold`}>{c.proveedor}</td>
      <td className={CEL}><CifraTabla monto={c.base} ancho="min-w-[5rem]" /></td>
      <td className={CEL}><CifraTabla monto={c.iva} ancho="min-w-[4.75rem]" /></td>
      <td className={`${CEL} font-semibold`}><CifraTabla monto={c.total} ancho="min-w-[5.25rem]" /></td>
    </tr>
  );
}

function TarjetasMovil({ compras, totales, onCorregir }: {
  compras: CompraReporte[]; totales: { base: number; iva: number; total: number }; onCorregir?: (c: CompraReporte) => void;
}) {
  return (
    <div className="flex flex-col gap-2 md:hidden print:hidden">
      <ul className="flex flex-col gap-2">
        {compras.map((c, i) => (
          <li key={`${c.fecha}-${c.numero ?? ''}-${i}`} className="flex flex-col gap-2 rounded-sheet bg-surface p-3.5 shadow-card ring-1 ring-line">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-dark">{c.proveedor}</p>
                <p className="text-xs text-muted">
                  {fechaCorta(c.fecha)} · {TEXTO_DOCUMENTO[c.tipo]} {[c.serie, c.numero].filter(Boolean).join(' ') || '—'}
                </p>
              </div>
              <span className="tabular whitespace-nowrap text-sm font-semibold text-dark">{formatCurrency(c.total)}</span>
            </div>
            {(c.pendiente_papel || facturaSinIva(c)) && (
              <div className="flex flex-wrap gap-1.5">
                {c.pendiente_papel && <span className={CHIP}>Falta comprobante</span>}
                {facturaSinIva(c) && <ChipSinIva onCorregir={onCorregir ? () => onCorregir(c) : undefined} />}
              </div>
            )}
            <dl className="grid grid-cols-3 gap-2 border-t border-line pt-2 text-xs">
              <div><dt className="text-muted">NIT</dt><dd className="truncate font-mono text-dark">{c.nit ?? '—'}</dd></div>
              <div><dt className="text-muted">Base</dt><dd className="tabular whitespace-nowrap text-dark">{formatCurrency(c.base)}</dd></div>
              <div><dt className="text-muted">IVA</dt><dd className="tabular whitespace-nowrap text-dark">{formatCurrency(c.iva)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-3 gap-2 rounded-card bg-light p-3.5 text-xs font-semibold ring-1 ring-line">
        <div><p className="text-muted">Base total</p><p className="tabular whitespace-nowrap text-dark">{formatCurrency(totales.base)}</p></div>
        <div><p className="text-muted">IVA total</p><p className="tabular whitespace-nowrap text-dark">{formatCurrency(totales.iva)}</p></div>
        <div className="text-right"><p className="text-muted">Total</p><p className="tabular whitespace-nowrap text-dark">{formatCurrency(totales.total)}</p></div>
      </div>
    </div>
  );
}

function TablaEscritorio({ compras, totales, onCorregir }: {
  compras: CompraReporte[]; totales: { base: number; iva: number; total: number }; onCorregir?: (c: CompraReporte) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { hayMas, revisar } = useDesbordeDerecho(scrollRef, compras.length);
  return (
    <div className="hidden md:block print:block">
      {hayMas && <p className="mb-1.5 flex justify-end text-xs font-medium text-muted print:hidden">Deslice de lado para ver Base, IVA y Total →</p>}
      <div className={cn('relative rounded-sheet bg-surface shadow-card ring-1 ring-line print:bg-white print:text-black print:ring-black/20',
        hayMas && 'after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-12 after:rounded-r-card after:bg-gradient-to-l after:from-track/90 after:via-surface/75 after:to-transparent print:after:hidden')}>
        <div ref={scrollRef} onScroll={revisar} className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[44rem] text-xs lg:min-w-0 xl:text-sm print:min-w-0">
            <thead className="border-b border-line text-left print:border-black/25">
              <tr>{COLUMNAS.map((c) => <th key={c} scope="col" className={`${TH} ${DERECHA.includes(c) ? 'text-right' : ''}`}>{c}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line print:divide-black/15">
              {compras.map((c, i) => <FilaCompra key={`${c.fecha}-${c.numero ?? ''}-${i}`} c={c} onCorregir={onCorregir} />)}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-line bg-light font-semibold print:border-black/30 print:bg-white">
                <th scope="row" colSpan={5} className={`${CEL} text-left`}>Totales</th>
                <td className={CEL}><CifraTabla monto={totales.base} ancho="min-w-[5rem]" /></td>
                <td className={CEL}><CifraTabla monto={totales.iva} ancho="min-w-[4.75rem]" /></td>
                <td className={CEL}><CifraTabla monto={totales.total} ancho="min-w-[5.25rem]" /></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

interface LibroProps { compras: CompraReporte[]; puedeCorregir: boolean; onCorregir: (c: CompraReporte) => void }

export function LibroCompras({ compras, puedeCorregir, onCorregir }: LibroProps) {
  const t = totalesCompras(compras);
  const corregir = puedeCorregir ? onCorregir : undefined;
  return (
    <section aria-labelledby="libro" className="flex flex-col gap-2">
      <h2 id="libro" className="text-lg font-semibold">Libro de compras</h2>
      {compras.length === 0 ? (
        <VacioErp compacto mensaje="Este mes no hay compras registradas." />
      ) : (
        <>
          <TarjetasMovil compras={compras} totales={t} onCorregir={corregir} />
          <TablaEscritorio compras={compras} totales={t} onCorregir={corregir} />
        </>
      )}
    </section>
  );
}
