/**
 * ElegirMes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pasar de un mes a otro con flechas.
 *
 * POR QUÉ EXISTE: Pagos realizados y Gastos se ven por mes, igual.
 *
 * DEPENDE DE: lib/dates.ts
 * USADO EN:   compras/pagos/PantallaPagosHechos.tsx, gastos/PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { etiquetaDeMes } from '@/lib/dates';

const FLECHA = 'grid size-11 flex-none place-items-center rounded-tile text-dark hover:bg-light disabled:text-muted-faint lg:size-10';

export function ElegirMes({ mes, esMesActual, onMover }: { mes: string; esMesActual: boolean; onMover: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-tile bg-surface ring-1 ring-line sm:w-64">
      <button type="button" className={FLECHA} aria-label="Mes anterior" onClick={() => onMover(-1)}><ChevronLeft size={18} aria-hidden /></button>
      <span className="text-sm font-semibold first-letter:uppercase" aria-live="polite">{etiquetaDeMes(mes)}</span>
      <button type="button" className={FLECHA} aria-label="Mes siguiente" disabled={esMesActual} onClick={() => onMover(1)}><ChevronRight size={18} aria-hidden /></button>
    </div>
  );
}
