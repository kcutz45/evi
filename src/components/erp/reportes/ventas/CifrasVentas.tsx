/**
 * CifrasVentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las cuatro cifras del período: vendido, cuántas ventas (y
 *            el promedio), ganancia (y el margen) y anuladas.
 *
 * POR QUÉ EXISTE: Es lo primero que el dueño quiere saber del día o del
 *            mes, antes del detalle por hora o por producto.
 *
 * DEPENDE DE: lib/reporteVentas.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/reportes/ventas/ReporteVentas.tsx
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import { ganancia, type ReporteVentas } from '@/lib/reporteVentas';

function Cifra({ titulo, valor, nota }: { titulo: string; valor: string; nota: string }) {
  return (
    <article className="flex flex-col gap-1 rounded-card bg-surface p-4 shadow-card ring-1 ring-line md:p-5 print:shadow-none print:ring-black/20">
      <h3 className="text-xs font-medium text-muted md:text-sm">{titulo}</h3>
      <p className="truncate text-2xl font-semibold tracking-tighter tabular-nums text-dark md:text-3xl">{valor}</p>
      <p className="text-xs font-normal text-muted">{nota}</p>
    </article>
  );
}

export function CifrasVentas({ r }: { r: ReporteVentas }) {
  const g = ganancia(r.total, r.costo);
  const promedio = r.ventas > 0 ? r.total / r.ventas : 0;
  return (
    <section aria-label="Resumen del período" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Cifra titulo="Vendido" valor={formatCurrency(r.total)} nota="Ventas confirmadas" />
      <Cifra titulo="Ventas" valor={String(r.ventas)} nota={r.ventas > 0 ? `Promedio ${formatCurrency(promedio)}` : 'Sin ventas'} />
      <Cifra titulo="Ganancia" valor={formatCurrency(g.monto)} nota={g.margen === null ? 'Sin ventas' : `${g.margen} % de lo vendido`} />
      <Cifra titulo="Anuladas" valor={String(r.anuladas)} nota={r.anuladas === 1 ? 'venta anulada' : 'ventas anuladas'} />
    </section>
  );
}
