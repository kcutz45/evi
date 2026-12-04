/**
 * LibroCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tabla del libro de compras del mes con su fila de totales;
 *            marca con "Falta papel" las que no tienen su documento y con
 *            "Sin IVA" las facturas que no dan crédito fiscal.
 *
 * POR QUÉ EXISTE: Es lo que el contador revisa línea por línea para el
 *            crédito fiscal. Solo pinta.
 *
 * DEPENDE DE: lib/reporteContador.ts, lib/comprasRegistradas.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { facturaSinIva, TEXTO_DOCUMENTO, totalesCompras, type CompraReporte } from '@/lib/reporteContador';

const TH = 'px-3 py-2 text-xs font-black uppercase tracking-wide text-muted';
const COLUMNAS = ['Fecha', 'Documento', 'Serie y número', 'NIT', 'Proveedor', 'Base', 'IVA', 'Total'];
const DERECHA = ['Base', 'IVA', 'Total'];
const NUM = 'px-3 py-2.5 text-right tabular-nums';

const CHIP = 'ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-black text-gold-ink ring-1 ring-gold';
const AYUDA_SIN_IVA = 'Esta factura no da crédito de IVA: revisá si el proveedor es pequeño contribuyente.';

function ChipSinIva({ onCorregir }: { onCorregir?: () => void }) {
  if (!onCorregir) return <span title={AYUDA_SIN_IVA} className={CHIP}>Sin IVA</span>;
  return (
    <button type="button" onClick={onCorregir} title={AYUDA_SIN_IVA} className={`${CHIP} hover:bg-gold hover:text-carbon`}>
      Sin IVA<span className="print:hidden"> · Corregir</span>
    </button>
  );
}

interface FilaProps { c: CompraReporte; onCorregir?: (c: CompraReporte) => void }

function FilaCompra({ c, onCorregir }: FilaProps) {
  return (
    <tr>
      <td className="px-3 py-2.5 font-semibold text-muted">{fechaCorta(c.fecha)}</td>
      <td className="px-3 py-2.5 font-bold">{TEXTO_DOCUMENTO[c.tipo]}</td>
      <td className="px-3 py-2.5 font-semibold">
        {[c.serie, c.numero].filter(Boolean).join(' ') || '—'}
        {c.pendiente_papel && (
          <span className={CHIP}>Falta papel</span>
        )}
        {facturaSinIva(c) && <ChipSinIva onCorregir={onCorregir ? () => onCorregir(c) : undefined} />}
      </td>
      <td className="px-3 py-2.5 font-semibold text-muted">{c.nit ?? '—'}</td>
      <td className="px-3 py-2.5 font-black">{c.proveedor}</td>
      <td className={NUM}>{formatCurrency(c.base)}</td>
      <td className={NUM}>{formatCurrency(c.iva)}</td>
      <td className={`${NUM} font-black`}>{formatCurrency(c.total)}</td>
    </tr>
  );
}

interface LibroProps { compras: CompraReporte[]; puedeCorregir: boolean; onCorregir: (c: CompraReporte) => void }

export function LibroCompras({ compras, puedeCorregir, onCorregir }: LibroProps) {
  const t = totalesCompras(compras);
  return (
    <section aria-labelledby="libro" className="flex flex-col gap-2">
      <h2 id="libro" className="text-lg font-black">Libro de compras</h2>
      {compras.length === 0 ? (
        <p className="rounded-card bg-surface px-6 py-8 text-center text-sm font-bold text-muted ring-1 ring-line">
          Este mes no hay compras registradas.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card bg-surface ring-1 ring-line">
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="border-b border-line text-left">
              <tr>
                {COLUMNAS.map((c) => <th key={c} scope="col" className={`${TH} ${DERECHA.includes(c) ? 'text-right' : ''}`}>{c}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {compras.map((c, i) => <FilaCompra key={`${c.fecha}-${c.numero ?? ''}-${i}`} c={c} onCorregir={puedeCorregir ? onCorregir : undefined} />)}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-line bg-light font-black">
                <th scope="row" colSpan={5} className="px-3 py-2.5 text-left">Totales</th>
                <td className={NUM}>{formatCurrency(t.base)}</td>
                <td className={NUM}>{formatCurrency(t.iva)}</td>
                <td className={NUM}>{formatCurrency(t.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
