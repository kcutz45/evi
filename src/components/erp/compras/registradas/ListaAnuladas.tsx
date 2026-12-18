/**
 * ListaAnuladas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las compras anuladas, en gris y sin acciones: documento,
 *            proveedor, total, cuándo se anuló, por qué y quién.
 *
 * POR QUÉ EXISTE: Las anuladas no se borran, pero tampoco deben mezclarse
 *            con las vigentes. Aquí se consultan aparte, con su motivo,
 *            para saber qué pasó. Solo pinta.
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { Ban } from 'lucide-react';
import { VacioErp } from '@/components/erp/VacioErp';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { FacturaAnulada } from '@/types/facturas';

const COLUMNAS = 'lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_8.75rem_minmax(0,1.6fr)]';

function FilaAnulada({ f, className }: { f: FacturaAnulada; className: string }) {
  return (
    <li className={cn('grid grid-cols-2 items-start gap-x-4 gap-y-1 rounded-card bg-light p-4 text-muted ring-1 ring-line xl:gap-x-5', COLUMNAS, className)}>
      <div className="min-w-0">
        <p className="w-fit rounded-full bg-surface px-2 py-0.5 text-xs font-medium ring-1 ring-line">Anulada</p>
        <p className="mt-1 break-words font-semibold line-through">{f.numero}</p>
      </div>
      <div className="min-w-0">
        <p className="break-words font-semibold">{f.proveedor}</p>
        <p className="text-xs font-normal">Compra del {fechaCorta(f.fecha)}</p>
      </div>
      <p className="tabular whitespace-nowrap font-semibold line-through lg:text-right">{formatCurrency(f.total)}</p>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <p className="text-sm font-medium text-dark">«{f.motivo}»</p>
        <p className="text-xs font-normal">Anulada el {fechaCorta(f.anuladaEl)}{f.anuladaPor ? ` por ${f.anuladaPor}` : ''}</p>
      </div>
    </li>
  );
}

export function ListaAnuladas({ anuladas, enCascada }: { anuladas: FacturaAnulada[]; enCascada: (i: number) => string }) {
  if (anuladas.length === 0) return <VacioErp Icon={Ban} mensaje="No hay compras anuladas." />;
  return (
    <ul className="flex flex-col gap-2" aria-label="Compras anuladas">
      {anuladas.map((f, i) => <FilaAnulada key={f.id} f={f} className={enCascada(i)} />)}
    </ul>
  );
}
