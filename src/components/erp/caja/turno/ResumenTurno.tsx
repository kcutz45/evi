/**
 * ResumenTurno.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que entró en el turno abierto, por forma de pago, con el
 *            fondo y las entradas y salidas de efectivo.
 *
 * POR QUÉ EXISTE: Cierre a ciegas (31_punto_venta.sql): quien abrió el
 *            turno recibe el detalle en null, porque con él se suma el
 *            efectivo esperado. A esa persona se le explica por qué no lo
 *            ve. Solo pinta.
 *
 * DEPENDE DE: lib/formasPago.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
import { EyeOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import { FORMAS_PAGO, nombreFormaPago } from '@/lib/formasPago';
import { formatCurrency } from '@/lib/formatCurrency';
import type { DetalleTurno } from '@/lib/ventaSchemas';

// Fondos sólidos: la grilla usa gap-px sobre bg-line y un fondo translúcido se veía gris.
function Dato({ texto, monto, tono }: { texto: string; monto: number; tono?: 'mint' | 'gold' }) {
  return (
    <div className={cn('min-w-0 flex-1 px-3.5 py-2.5 last:odd:col-span-2 last:odd:flex last:odd:items-center last:odd:justify-between md:last:odd:block md:last:odd:col-span-1',
      tono === 'mint' ? 'bg-mint-soft text-mint-ink dark:text-mint-dark' : tono === 'gold' ? 'bg-gold-soft text-gold-ink' : 'bg-surface')}>
      <p className="truncate text-xs font-medium opacity-80">{texto}</p>
      <p className="tabular whitespace-nowrap text-lg font-semibold leading-tight">{formatCurrency(monto)}</p>
    </div>
  );
}

export function ResumenTurno({ detalle }: { detalle: DetalleTurno | null }) {
  if (!detalle) {
    return (
      <p className="flex items-start gap-3 rounded-sheet bg-surface p-3.5 text-sm font-normal text-muted shadow-card ring-1 ring-line">
        <EyeOff size={18} className="mt-0.5 flex-none" aria-hidden />
        Arqueo a ciegas: el efectivo esperado en caja se muestra únicamente después de registrar el conteo de cierre.
      </p>
    );
  }
  const formas = FORMAS_PAGO.filter((f) => f === 'efectivo' || (detalle.formas[f] ?? 0) > 0);
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card bg-line shadow-card ring-1 ring-line md:flex">
      <Dato texto="Fondo inicial" monto={detalle.fondo} />
      {formas.map((f) => <Dato key={f} texto={nombreFormaPago(f)} monto={detalle.formas[f] ?? 0} tono={f === 'efectivo' ? 'mint' : undefined} />)}
      {detalle.entradas > 0 && <Dato texto="Ingresos de efectivo" monto={detalle.entradas} />}
      {detalle.salidas > 0 && <Dato texto="Egresos y retiros" monto={detalle.salidas} tono="gold" />}
    </div>
  );
}
