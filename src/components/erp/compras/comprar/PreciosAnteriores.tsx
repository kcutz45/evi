/**
 * PreciosAnteriores.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Debajo de cada producto del carrito: a cuánto se compró antes y con quién.
 *
 * POR QUÉ EXISTE: Quien compra decide con el precio anterior a la vista.
 *
 * DEPENDE DE: hooks/usePreciosProveedores.ts, lib/dates.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/comprar/FilaCarrito.tsx
 * ---------------------------------------------------------------
 */
import { ChevronDown } from 'lucide-react';
import { fechaConAnio } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { UltimaCompra } from '@/services/erp/costoPapelService';
import { cn } from '@/lib/cn';

interface PreciosAnterioresProps {
  precios: UltimaCompra[];
  proveedorId: string;
  // Unidades de la presentación elegida: el costo se guarda por unidad.
  factor: number;
}

export function PreciosAnteriores({ precios, proveedorId, factor }: PreciosAnterioresProps) {
  const [menor] = precios;
  if (!menor) return null;
  const deEste = precios.find((p) => p.proveedorId === proveedorId);
  const otroMasBajo = deEste && menor !== deEste && menor.costo < deEste.costo;
  const texto = deEste ? `Última compra ${formatCurrency(deEste.costo * factor)}` : `${menor.proveedor ?? 'Otro proveedor'}: ${formatCurrency(menor.costo * factor)}`;
  return (
    <details className="group text-xs">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-muted hover:text-dark lg:min-h-7 [&::-webkit-details-marker]:hidden">
        <span>{texto}{otroMasBajo && <span className="font-semibold text-gold-ink"> · más bajo {formatCurrency(menor.costo * factor)}</span>}</span>
        <ChevronDown size={14} aria-label="Ver precios por proveedor" className="transition-transform group-open:rotate-180" />
      </summary>
      <ul className="mt-1 flex flex-col divide-y divide-line rounded-tile bg-light px-3 ring-1 ring-line">
        {precios.map((p) => (
          <li key={p.proveedorId ?? 'sin'} className="flex items-baseline justify-between gap-3 py-1.5">
            <span className={cn('min-w-0 truncate', p.proveedorId === proveedorId && 'font-semibold')}>{p.proveedor ?? 'Sin proveedor'} <span className="font-normal text-muted">· {fechaConAnio(p.fecha)}</span></span>
            <span className="tabular flex-none font-semibold">{formatCurrency(p.costo * factor)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
