/**
 * ResumenIva.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los tres recuadros de arriba: IVA a pagar (el grande, con
 *            débito y crédito), compras del mes y ventas del mes.
 *
 * POR QUÉ EXISTE: Lo primero que el contador (y el dueño) quiere saber es
 *            cuánto IVA toca pagar. Si da negativo no es deuda: es un
 *            remanente de crédito que pasa al mes siguiente.
 *
 * DEPENDE DE: lib/reporteContador.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { ivaAPagar, totalesCompras, type ReporteMes } from '@/lib/reporteContador';

function Recuadro({ titulo, valor, ayuda }: { titulo: string; valor: string; ayuda: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-card bg-surface p-4 ring-1 ring-line md:p-5">
      <p className="text-sm font-medium text-muted">{titulo}</p>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{valor}</p>
      <p className="text-xs font-normal text-muted">{ayuda}</p>
    </div>
  );
}

export function ResumenIva({ r }: { r: ReporteMes }) {
  const iva = ivaAPagar(r);
  const remanente = iva < 0;
  const compras = totalesCompras(r.compras);
  return (
    <section aria-label="Resumen del mes" className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr]">
      <div className="flex flex-col gap-2 rounded-card bg-fuerte p-5 text-fuerte-ink dark:bg-surface dark:text-dark dark:ring-1 dark:ring-line md:p-6">
        <p className="text-sm font-medium">{remanente ? 'Remanente de crédito' : 'IVA a pagar'}</p>
        <p className={cn('text-4xl font-semibold tracking-tight tabular-nums md:text-5xl', remanente && 'dark:text-mint-dark')}>{formatCurrency(Math.abs(iva))}</p>
        <p className="text-sm font-normal text-fuerte-ink/85 dark:text-muted">
          Débito (ventas) {formatCurrency(r.iva.debito)} · Crédito (compras) {formatCurrency(r.iva.credito)}
        </p>
        {remanente && <p className="text-sm font-normal text-fuerte-ink/85 dark:text-muted">No debés IVA este mes; el crédito pasa al mes siguiente.</p>}
      </div>
      <Recuadro titulo="Compras del mes" valor={formatCurrency(compras.total)}
        ayuda={`${r.compras.length} ${r.compras.length === 1 ? 'documento' : 'documentos'}`} />
      <Recuadro titulo="Ventas del mes" valor={formatCurrency(r.ventas.total)}
        ayuda={`${r.ventas.cantidad} ${r.ventas.cantidad === 1 ? 'venta' : 'ventas'}`} />
    </section>
  );
}
