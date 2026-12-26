/**
 * ComparaBodega.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que anotó bodega al recibir, lo que dice el papel y la
 *            diferencia, uno al lado del otro. Si cuadran, «Cuadra»; si
 *            no, la diferencia en dorado y qué pasa con ella.
 *
 * POR QUÉ EXISTE: Prueba de usuario con Codex: el aviso de diferencia era
 *            un párrafo y con prisa se guardaba un total equivocado.
 *            Con los tres números a la vista se ve al instante. Solo pinta.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/compra/SeccionesCompra.tsx,
 *             components/erp/compras/compra/HojaConfirmarCompra.tsx
 * ---------------------------------------------------------------
 */
import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';

// Diferencia que se toma como redondeo al comparar con lo de bodega.
export const REDONDEO_BODEGA = 0.1;

export const difiere = (papel: number | null, bodega: number) => papel !== null && Math.abs(papel - bodega) > REDONDEO_BODEGA;

function Celda({ titulo, valor, clase }: { titulo: string; valor: string; clase?: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="text-xs font-medium uppercase tracking-wide opacity-80">{titulo}</span>
      <span className={cn('tabular whitespace-nowrap text-sm font-semibold sm:text-base', clase)}>{valor}</span>
    </div>
  );
}

export function ComparaBodega({ bodega, papel }: { bodega: number; papel: number | null }) {
  const distinto = difiere(papel, bodega);
  const diferencia = (papel ?? 0) - bodega;
  return (
    <div className={cn('flex flex-col gap-2 rounded-tile px-3 py-2.5 ring-1', distinto ? 'bg-gold-soft text-gold-ink ring-gold' : 'bg-light text-dark ring-line')}>
      <div className="grid grid-cols-3 gap-2">
        <Celda titulo="En recepción" valor={formatCurrency(bodega)} />
        <Celda titulo="Comprobante" valor={papel === null ? '—' : formatCurrency(papel)} />
        {distinto
          ? <Celda titulo="Diferencia" valor={`${diferencia > 0 ? '+' : '−'}${formatCurrency(Math.abs(diferencia))}`} />
          : <span className="inline-flex items-center gap-1.5 self-center text-sm font-semibold text-mint-dark"><CheckCircle2 size={16} aria-hidden /> Cuadra</span>}
      </div>
      {distinto && (
        <p className="text-xs font-medium">
          {diferencia > 0 ? 'El comprobante indica más de lo ingresado.' : 'El comprobante indica menos de lo ingresado.'} Se guarda con el total del comprobante y la diferencia queda anotada aparte para revisarla.
        </p>
      )}
    </div>
  );
}
