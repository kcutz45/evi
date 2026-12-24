/**
 * EncabezadoVentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Título del reporte de ventas, el cambio entre «Día» y
 *            «Mes», las flechas para ir al período anterior o siguiente
 *            y el botón de imprimir.
 *
 * POR QUÉ EXISTE: El dueño pregunta por hoy y por el mes; con dos botones
 *            y dos flechas llega a cualquier día o mes sin calendario.
 *
 * DEPENDE DE: lib/reporteVentas.ts, lib/cn.ts
 * USADO EN:   components/erp/reportes/ventas/ReporteVentas.tsx
 * ---------------------------------------------------------------
 */
import { ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { cn } from '@/lib/cn';
import { etiquetaPeriodo, type ModoPeriodo, type Periodo } from '@/lib/reporteVentas';

const FLECHA = 'grid size-11 place-items-center rounded-tile bg-surface text-dark ring-1 ring-line hover:bg-light disabled:opacity-40 disabled:hover:bg-surface';
const MODOS: { modo: ModoPeriodo; texto: string }[] = [{ modo: 'dia', texto: 'Día' }, { modo: 'mes', texto: 'Mes' }];

interface EncabezadoVentasProps {
  periodo: Periodo;
  hoy: string;
  esActual: boolean;
  onModo: (modo: ModoPeriodo) => void;
  onAnterior: () => void;
  onSiguiente: () => void;
}

export function EncabezadoVentas(p: EncabezadoVentasProps) {
  const anterior = p.periodo.modo === 'dia' ? 'Día anterior' : 'Mes anterior';
  const siguiente = p.periodo.modo === 'dia' ? 'Día siguiente' : 'Mes siguiente';
  return (
    <>
      <h2 className="hidden text-2xl font-semibold print:block">Ventas · {etiquetaPeriodo(p.periodo, p.hoy)}</h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between print:hidden">
        <div role="group" aria-label="Ver por" className="inline-flex self-start rounded-tile bg-track p-1">
          {MODOS.map(({ modo, texto }) => (
            <button key={modo} type="button" aria-pressed={p.periodo.modo === modo} onClick={() => p.onModo(modo)}
              className={cn('min-h-[44px] rounded-[10px] px-5 text-sm font-semibold transition-colors lg:min-h-9',
                p.periodo.modo === modo ? 'bg-surface text-dark shadow-card' : 'text-muted hover:text-dark')}>
              {texto}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={p.onAnterior} aria-label={anterior} className={FLECHA}><ChevronLeft size={20} aria-hidden /></button>
          <p className="min-w-0 flex-1 text-center text-base font-semibold sm:min-w-56 sm:flex-none" aria-live="polite">{etiquetaPeriodo(p.periodo, p.hoy)}</p>
          <button type="button" onClick={p.onSiguiente} disabled={p.esActual} aria-label={siguiente} className={FLECHA}><ChevronRight size={20} aria-hidden /></button>
          <button type="button" onClick={() => window.print()} aria-label="Imprimir" className={cn(FLECHA, 'ml-1')}><Printer size={18} aria-hidden /></button>
        </div>
      </div>
    </>
  );
}
