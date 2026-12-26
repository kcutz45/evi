/**
 * ProductosVendidos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué se vendió en el período, del que más dinero dejó al que
 *            menos: unidades, total y ganancia de cada producto.
 *
 * POR QUÉ EXISTE: «Qué se está vendiendo» (pedido del cliente,
 *            17-dic-2026). En celular cada producto es un renglón de dos
 *            líneas; desde tablet, columnas alineadas.
 *
 * DEPENDE DE: lib/reporteVentas.ts, lib/panelHoy.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/reportes/ventas/ReporteVentas.tsx
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import { cantidadConUnidad } from '@/lib/panelHoy';
import { ganancia, type ProductoVendido } from '@/lib/reporteVentas';
import { CifraTabla } from '../../CifraTabla';

const COLUMNAS = 'md:grid md:grid-cols-[2rem_minmax(0,1fr)_8rem_7rem_7rem] md:items-center md:gap-3';

function Fila({ p, puesto }: { p: ProductoVendido; puesto: number }) {
  const g = ganancia(p.total, p.costo);
  return (
    <li className={`flex items-start gap-3 py-2.5 ${COLUMNAS}`}>
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-track text-xs font-semibold text-dark">{puesto}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-dark">{p.producto}</span>
        <span className="block text-xs font-normal text-muted md:hidden">
          {cantidadConUnidad(p.unidades, p.unidad)} · ganancia {p.costo > 0 ? formatCurrency(g.monto) : 'sin costo'}
        </span>
      </span>
      <span className="hidden text-right text-sm tabular-nums text-muted md:block">{cantidadConUnidad(p.unidades, p.unidad)}</span>
      <span className="hidden text-sm text-muted md:block">{p.costo > 0 ? <CifraTabla monto={g.monto} /> : <span className="block text-right">Sin costo</span>}</span>
      <span className="shrink-0 text-right text-sm font-semibold tabular-nums text-dark md:hidden">{formatCurrency(p.total)}</span>
      <span className="hidden text-sm font-semibold text-dark md:block"><CifraTabla monto={p.total} /></span>
    </li>
  );
}

export function ProductosVendidos({ productos }: { productos: ProductoVendido[] }) {
  const sinCosto = productos.some((p) => p.costo === 0 && p.total > 0);
  return (
    <section aria-labelledby="titulo-productos" className="flex flex-col gap-2 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5 print:shadow-none print:ring-black/20">
      <h3 id="titulo-productos" className="text-sm font-semibold text-dark">Qué se vendió</h3>
      {productos.length === 0 ? (
        <p className="text-sm font-normal text-muted">No hubo ventas en este período.</p>
      ) : (
        <>
          <div className={`hidden text-xs font-medium text-muted ${COLUMNAS}`}>
            <span>#</span><span>Producto</span><span className="text-right">Cantidad</span>
            <span className="text-right">Ganancia</span><span className="text-right">Vendido</span>
          </div>
          <ol className="flex flex-col divide-y divide-line">
            {productos.map((p, i) => <Fila key={p.producto} p={p} puesto={i + 1} />)}
          </ol>
          {sinCosto && (
            <p className="text-xs font-normal text-muted">
              Los productos «sin costo» todavía no tienen una compra registrada: cuentan como si no costaran nada, así que la ganancia de arriba sale más alta de lo real.
            </p>
          )}
        </>
      )}
    </section>
  );
}
