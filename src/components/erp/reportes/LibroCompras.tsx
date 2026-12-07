/**
 * LibroCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tabla del libro de compras del mes con su fila de totales;
 *            marca con "Falta papel" las que no tienen su documento y con
 *            "Sin IVA" las facturas que no dan crédito fiscal.
 *
 * POR QUÉ EXISTE: Es lo que el contador revisa línea por línea para el
 *            crédito fiscal. En PC entra completa sin cortar IVA; en
 *            tablet indica desplazamiento lateral y en celular usa tarjetas.
 *
 * DEPENDE DE: lib/reporteContador.ts, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { facturaSinIva, TEXTO_DOCUMENTO, totalesCompras, type CompraReporte } from '@/lib/reporteContador';

const TH = 'px-2 py-2 text-[11px] font-medium uppercase tracking-wide text-muted xl:px-3 xl:text-xs';
const CEL = 'px-2 py-2.5 xl:px-3';
const NUM = `${CEL} whitespace-nowrap text-right tabular-nums`;
const COLUMNAS = ['Fecha', 'Documento', 'Serie y número', 'NIT', 'Proveedor', 'Base', 'IVA', 'Total'];
const DERECHA = ['Base', 'IVA', 'Total'];
const CHIP = 'ml-1.5 inline-block rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink ring-1 ring-gold';
const AYUDA_SIN_IVA = 'Esta factura no da crédito de IVA: revisá si el proveedor es pequeño contribuyente.';

function ChipSinIva({ onCorregir }: { onCorregir?: () => void }) {
  if (!onCorregir) return <span title={AYUDA_SIN_IVA} className={CHIP}>Sin IVA</span>;
  return (
    <button type="button" onClick={onCorregir} title={AYUDA_SIN_IVA}
      className={`${CHIP} min-h-11 hover:bg-gold hover:text-carbon md:min-h-8`}>
      Sin IVA<span className="print:hidden"> · Corregir</span>
    </button>
  );
}

function FilaCompra({ c, onCorregir }: { c: CompraReporte; onCorregir?: (c: CompraReporte) => void }) {
  return (
    <tr>
      <td className={`${CEL} whitespace-nowrap font-normal text-muted`}>{fechaCorta(c.fecha)}</td>
      <td className={`${CEL} whitespace-nowrap font-medium`}>{TEXTO_DOCUMENTO[c.tipo]}</td>
      <td className={`${CEL} min-w-0 font-normal`}>
        <span>{[c.serie, c.numero].filter(Boolean).join(' ') || '—'}</span>
        {c.pendiente_papel && <span className={CHIP}>Falta papel</span>}
        {facturaSinIva(c) && <ChipSinIva onCorregir={onCorregir ? () => onCorregir(c) : undefined} />}
      </td>
      <td className={`${CEL} whitespace-nowrap font-normal text-muted`}>{c.nit ?? '—'}</td>
      <td className={`${CEL} min-w-0 font-semibold`}>{c.proveedor}</td>
      <td className={NUM}>{formatCurrency(c.base)}</td>
      <td className={NUM}>{formatCurrency(c.iva)}</td>
      <td className={`${NUM} font-semibold`}>{formatCurrency(c.total)}</td>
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
          <li key={`${c.fecha}-${c.numero ?? ''}-${i}`} className="flex flex-col gap-2 rounded-card bg-surface p-3.5 ring-1 ring-line">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-dark">{c.proveedor}</p>
                <p className="text-xs text-muted">
                  {fechaCorta(c.fecha)} · {TEXTO_DOCUMENTO[c.tipo]} {[c.serie, c.numero].filter(Boolean).join(' ') || '—'}
                </p>
              </div>
              <span className="tabular whitespace-nowrap font-mono text-sm font-semibold text-dark">{formatCurrency(c.total)}</span>
            </div>
            {(c.pendiente_papel || facturaSinIva(c)) && (
              <div className="flex flex-wrap gap-1.5">
                {c.pendiente_papel && <span className={CHIP}>Falta papel</span>}
                {facturaSinIva(c) && <ChipSinIva onCorregir={onCorregir ? () => onCorregir(c) : undefined} />}
              </div>
            )}
            <dl className="grid grid-cols-3 gap-2 border-t border-line pt-2 text-xs">
              <div><dt className="text-muted">NIT</dt><dd className="truncate font-mono text-dark">{c.nit ?? '—'}</dd></div>
              <div><dt className="text-muted">Base</dt><dd className="tabular font-mono text-dark">{formatCurrency(c.base)}</dd></div>
              <div><dt className="text-muted">IVA</dt><dd className="tabular font-mono text-dark">{formatCurrency(c.iva)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-3 gap-2 rounded-card bg-light p-3.5 text-xs font-semibold ring-1 ring-line">
        <div><p className="text-muted">Base total</p><p className="tabular font-mono text-dark">{formatCurrency(totales.base)}</p></div>
        <div><p className="text-muted">IVA total</p><p className="tabular font-mono text-dark">{formatCurrency(totales.iva)}</p></div>
        <div className="text-right"><p className="text-muted">Total</p><p className="tabular font-mono text-dark">{formatCurrency(totales.total)}</p></div>
      </div>
    </div>
  );
}

function TablaEscritorio({ compras, totales, onCorregir }: {
  compras: CompraReporte[]; totales: { base: number; iva: number; total: number }; onCorregir?: (c: CompraReporte) => void;
}) {
  return (
    <div className="hidden md:block print:block">
      <p className="mb-1.5 hidden justify-end text-xs font-medium text-muted md:flex lg:hidden print:hidden">
        Deslizá de lado para ver Base, IVA y Total →
      </p>
      <div className="relative rounded-card bg-surface ring-1 ring-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-xs lg:min-w-0 xl:text-sm">
            <thead className="border-b border-line text-left">
              <tr>{COLUMNAS.map((c) => <th key={c} scope="col" className={`${TH} ${DERECHA.includes(c) ? 'text-right' : ''}`}>{c}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {compras.map((c, i) => <FilaCompra key={`${c.fecha}-${c.numero ?? ''}-${i}`} c={c} onCorregir={onCorregir} />)}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-line bg-light font-semibold">
                <th scope="row" colSpan={5} className={`${CEL} text-left`}>Totales</th>
                <td className={NUM}>{formatCurrency(totales.base)}</td>
                <td className={NUM}>{formatCurrency(totales.iva)}</td>
                <td className={NUM}>{formatCurrency(totales.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 rounded-r-card bg-gradient-to-l from-track/90 via-surface/75 to-transparent lg:hidden print:hidden" />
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
        <p className="rounded-card bg-surface px-6 py-8 text-center text-sm font-medium text-muted ring-1 ring-line">
          Este mes no hay compras registradas.
        </p>
      ) : (
        <>
          <TarjetasMovil compras={compras} totales={t} onCorregir={corregir} />
          <TablaEscritorio compras={compras} totales={t} onCorregir={corregir} />
        </>
      )}
    </section>
  );
}
