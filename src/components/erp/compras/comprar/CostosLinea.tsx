/**
 * CostosLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En cada producto del ticket: último costo, promedio y el proveedor de menor costo; al tocarlo, lo que cobró cada uno.
 *
 * POR QUÉ EXISTE: Quien compra decide con el precio anterior a la vista. Reemplaza a PreciosAnteriores.
 *
 * DEPENDE DE: lib/costosCompra.ts, CifraTabla
 * USADO EN:   components/erp/compras/comprar/LineaTicketCompra.tsx
 * ---------------------------------------------------------------
 */
import { ChevronDown } from 'lucide-react';
import { CifraTabla } from '@/components/erp/CifraTabla';
import { cn } from '@/lib/cn';
import { compararCosto } from '@/lib/costosCompra';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CostoProveedor } from '@/services/erp/costoPapelService';

interface CostosLineaProps {
  // null: todavía cargan o no se pudieron leer; no se afirma nada.
  precios: CostoProveedor[] | null;
  proveedorId: string;
  // Unidades de la presentación elegida: el costo se guarda por unidad.
  factor: number;
  costoActual: number | null;
}

export function CostosLinea({ precios, proveedorId, factor, costoActual }: CostosLineaProps) {
  if (!precios) return null;
  const c = compararCosto(precios, proveedorId, factor, costoActual);
  if (!c) return <p className="text-xs text-muted">Primera compra de este producto.</p>;
  return (
    <details className="group text-xs">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-1.5 text-muted hover:text-dark lg:min-h-7 [&::-webkit-details-marker]:hidden">
        <span className="tabular">Último {formatCurrency(c.ultimo)}{c.ultimoDeOtro && ` (${c.ultimoDeOtro})`}{c.promedio !== c.ultimo && ` · Promedio ${formatCurrency(c.promedio)}`}<ChevronDown size={14} aria-label="Ver costos por proveedor" className="ml-1 inline align-text-bottom transition-transform group-open:rotate-180" /></span>
        {c.menor && <span className="tabular basis-full font-semibold text-gold-ink">Menor costo: {c.menor.proveedor}, {formatCurrency(c.menor.costo)}</span>}
      </summary>
      <ul className="mt-1 flex flex-col divide-y divide-line rounded-tile bg-light px-3 ring-1 ring-line">
        {precios.map((p) => (
          <li key={p.proveedorId ?? 'sin'} className="flex items-baseline justify-between gap-3 py-1.5">
            <span className={cn('min-w-0 break-words', p.proveedorId === proveedorId && 'font-semibold')}>{p.proveedor ?? 'Sin proveedor'} <span className="font-normal text-muted">· {fechaConAnio(p.fecha)}</span></span>
            <span className="flex-none font-semibold"><CifraTabla monto={p.costo * factor} /></span>
          </li>
        ))}
      </ul>
    </details>
  );
}
