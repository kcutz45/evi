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

function Dato({ texto, monto, tono }: { texto: string; monto: number; tono?: 'mint' | 'gold' }) {
  return (
    <div className={cn('rounded-tile px-4 py-3 ring-1 ring-line',
      tono === 'mint' ? 'bg-mint-soft text-mint-ink dark:text-mint-dark' : tono === 'gold' ? 'bg-gold-soft text-gold-ink' : 'bg-surface')}>
      <p className="text-xs font-medium opacity-80">{texto}</p>
      <p className="text-xl font-semibold tabular">{formatCurrency(monto)}</p>
    </div>
  );
}

export function ResumenTurno({ detalle }: { detalle: DetalleTurno | null }) {
  if (!detalle) {
    return (
      <p className="flex items-start gap-3 rounded-card bg-surface p-4 text-sm font-normal text-muted ring-1 ring-line">
        <EyeOff size={18} className="mt-0.5 flex-none" aria-hidden />
        Arqueo a ciegas: el efectivo esperado en caja se muestra únicamente después de registrar el conteo de cierre.
      </p>
    );
  }
  const formas = FORMAS_PAGO.filter((f) => f === 'efectivo' || (detalle.formas[f] ?? 0) > 0);
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
      <Dato texto="Fondo inicial" monto={detalle.fondo} />
      {formas.map((f) => <Dato key={f} texto={nombreFormaPago(f)} monto={detalle.formas[f] ?? 0} tono={f === 'efectivo' ? 'mint' : undefined} />)}
      {detalle.entradas > 0 && <Dato texto="Ingresos de efectivo" monto={detalle.entradas} />}
      {detalle.salidas > 0 && <Dato texto="Egresos y retiros" monto={detalle.salidas} tono="gold" />}
    </div>
  );
}
