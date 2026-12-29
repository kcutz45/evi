/**
 * ResumenMes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Compras del mes, cuánto de eso tiene factura y ventas del mes.
 *
 * POR QUÉ EXISTE: El IVA lo calcula el contador con las facturas (dueño,
 *            29-dic-2026); aquí van los totales tal como se registraron.
 *
 * DEPENDE DE: lib/reporteContador.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import { totalesCompras, type ReporteMes } from '@/lib/reporteContador';

function Recuadro({ titulo, valor, ayuda }: { titulo: string; valor: string; ayuda: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5 print:break-inside-avoid print:bg-white print:text-black print:ring-black/20">
      <p className="text-sm font-medium text-muted print:text-black/75">{titulo}</p>
      <p className="whitespace-nowrap text-2xl font-semibold tracking-tight tabular-nums">{valor}</p>
      <p className="text-xs font-normal text-muted print:text-black/75">{ayuda}</p>
    </div>
  );
}

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function ResumenMes({ r }: { r: ReporteMes }) {
  const compras = totalesCompras(r.compras);
  const facturas = r.compras.filter((c) => c.tipo === 'factura').length;
  return (
    <section aria-label="Resumen del mes" className="grid gap-3 sm:grid-cols-3">
      <Recuadro titulo="Compras del mes" valor={formatCurrency(compras.total)} ayuda={cuantos(r.compras.length, 'documento', 'documentos')} />
      <Recuadro titulo="Compras con factura" valor={formatCurrency(compras.conFactura)} ayuda={cuantos(facturas, 'factura', 'facturas')} />
      <Recuadro titulo="Ventas del mes" valor={formatCurrency(r.ventas.total)} ayuda={cuantos(r.ventas.cantidad, 'venta', 'ventas')} />
    </section>
  );
}
