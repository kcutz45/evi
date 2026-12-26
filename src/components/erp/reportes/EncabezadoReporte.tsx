/**
 * EncabezadoReporte.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Título del reporte, selector de mes, chip de mes abierto o
 *            cerrado y los botones de descargar el libro de compras e
 *            imprimir.
 *
 * POR QUÉ EXISTE: Es lo primero que se ve; el mes y las acciones deben
 *            estar a la mano. Los controles no salen al imprimir. Solo
 *            pinta; la descarga la pide la pantalla.
 *
 * DEPENDE DE: lib/dates.ts, lib/cn.ts
 * USADO EN:   components/erp/reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import { cn } from '@/lib/cn';
import { etiquetaDeMes } from '@/lib/dates';

interface EncabezadoReporteProps {
  mes: string;
  esActual: boolean;
  estado: 'abierto' | 'cerrado' | null;
  puedeDescargar: boolean;
  empresa?: { nombre: string; nit: string } | null;
  onAnterior: () => void;
  onSiguiente: () => void;
  onDescargar: () => void;
}

const FLECHA = 'grid size-11 place-items-center rounded-tile bg-surface text-dark ring-1 ring-line hover:bg-light disabled:opacity-40 disabled:hover:bg-surface';
const ACCION = 'inline-flex h-11 items-center gap-2 rounded-tile px-4 text-sm font-semibold disabled:opacity-40';

export function EncabezadoReporte(p: EncabezadoReporteProps) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-1">
        {p.empresa && <p className="hidden text-xs font-medium text-black/75 print:block">{p.empresa.nombre} · NIT {p.empresa.nit}</p>}
        <h2 className="text-xl font-semibold tracking-tight print:text-2xl">Reporte para el contador</h2>
        <p className="text-sm font-medium text-muted print:text-black/75">Resumen del mes, listo para enviar.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 print:hidden">
          <button type="button" onClick={p.onAnterior} aria-label="Mes anterior" className={FLECHA}>
            <ChevronLeft size={20} aria-hidden />
          </button>
          <p className="min-w-40 text-center text-lg font-semibold capitalize" aria-live="polite">{etiquetaDeMes(p.mes)}</p>
          <button type="button" onClick={p.onSiguiente} disabled={p.esActual} aria-label="Mes siguiente" className={FLECHA}>
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
        <p className="hidden text-lg font-semibold capitalize print:block">{etiquetaDeMes(p.mes)}</p>
        {p.estado && (
          <span className={cn('rounded-full px-3 py-1 text-xs font-medium print:bg-white print:text-black print:ring-1 print:ring-black/25 dark:print:text-black', p.estado === 'abierto' ? 'bg-mint-soft text-mint-ink dark:text-mint-dark' : 'bg-light text-muted ring-1 ring-line')}>
            {p.estado === 'abierto' ? 'Mes abierto' : 'Mes cerrado'}
          </span>
        )}
        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" onClick={p.onDescargar} disabled={!p.puedeDescargar} className={cn(ACCION, 'bg-fuerte text-fuerte-ink hover:bg-fuerte-soft')}>
            <Download size={18} aria-hidden /> Descargar libro de compras
          </button>
          <button type="button" onClick={() => window.print()} className={cn(ACCION, 'bg-surface text-dark ring-1 ring-line hover:bg-light')}>
            <Printer size={18} aria-hidden /> Imprimir
          </button>
        </div>
      </div>
    </header>
  );
}
