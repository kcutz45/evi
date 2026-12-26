/**
 * ListaAnuladas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las compras anuladas en tabla compacta, en gris y sin
 *            acciones: documento, proveedor, total, cuándo se anuló, por
 *            qué y quién.
 *
 * POR QUÉ EXISTE: Las anuladas no se borran, pero tampoco deben mezclarse
 *            con las vigentes. En ronda 15 pasan a filas divididas para
 *            aprovechar el alto de pantalla. Solo pinta.
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/registradas/TablaCompras.tsx
 * ---------------------------------------------------------------
 */
import { Ban } from 'lucide-react';
import { VacioErp } from '@/components/erp/VacioErp';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { FacturaAnulada } from '@/types/facturas';
import { CifraTabla } from '../../CifraTabla';

const COLUMNAS = 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_7rem_minmax(0,1.5fr)]';

function FilaAnulada({ f, className }: { f: FacturaAnulada; className: string }) {
  return (
    <li className={cn('grid grid-cols-2 items-center gap-x-3 gap-y-1 px-3.5 py-2.5 text-muted', COLUMNAS, className)}>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold line-through">{f.numero}</p>
        <p className="text-xs font-normal">Compra del {fechaCorta(f.fecha)}</p>
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-dark/80">{f.proveedor}</p>
        <span className="inline-block w-fit rounded-full bg-surface px-2 py-0.5 text-xs font-medium ring-1 ring-line">Anulada</span>
      </div>
      <p className="tabular whitespace-nowrap text-sm font-semibold line-through lg:hidden">{formatCurrency(f.total)}</p>
      <div className="hidden text-sm font-semibold line-through lg:block"><CifraTabla monto={f.total} /></div>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <p className="truncate text-sm font-medium text-dark" title={f.motivo}>«{f.motivo}»</p>
        <p className="text-xs font-normal">Anulada el {fechaCorta(f.anuladaEl)}{f.anuladaPor ? ` por ${f.anuladaPor}` : ''}</p>
      </div>
    </li>
  );
}

export function ListaAnuladas({ anuladas, enCascada }: { anuladas: FacturaAnulada[]; enCascada: (i: number) => string }) {
  if (anuladas.length === 0) return <VacioErp Icon={Ban} mensaje="No hay compras anuladas." />;
  return (
    <div className="overflow-hidden rounded-card bg-light/70 ring-1 ring-line">
      <div className={cn('hidden gap-x-3 border-b border-line bg-light px-3.5 py-2 text-xs font-medium uppercase tracking-wide text-muted lg:grid', COLUMNAS)} aria-hidden>
        <span>Documento</span>
        <span>Proveedor</span>
        <span className="text-right">Total</span>
        <span>Motivo y fecha</span>
      </div>
      <ul className="divide-y divide-line" aria-label="Compras anuladas">
        {anuladas.map((f, i) => <FilaAnulada key={f.id} f={f} className={enCascada(i)} />)}
      </ul>
    </div>
  );
}
