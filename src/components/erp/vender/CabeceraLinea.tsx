/**
 * CabeceraLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La primera línea de un producto vendido: nombre, qué lleva, total
 *            y eliminar.
 *
 * POR QUÉ EXISTE: En teléfono cada producto ocupaba media pantalla y no cabían
 *            más (dueño, 28-dic-2026). Ahí queda en un renglón y se toca para
 *            abrirlo y modificarlo; desde tableta va siempre abierto.
 *
 * DEPENDE DE: lib/cantidadTicket.ts, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/LineaMadre.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronDown, Trash2 } from 'lucide-react';
import { unidadesDe } from '@/lib/cantidadTicket';
import { enPlural } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { totalDeLineas, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { unidadDe } from '@/lib/ticketMadre';

// «31 unidades en total»: solo si hace falta sumar (fardos, blísteres…).
function resumenDe(p: ProductoMadre, filas: LineaCobro[]): string | null {
  if (filas.every((l) => l.presentacion.factor === 1)) return null;
  const n = unidadesDe(filas);
  return `${n} ${enPlural(n, unidadDe(p)?.nombre ?? 'Unidad').toLowerCase()} en total`;
}

// «5 fardos + 1 unidad»: lo que se ve en teléfono con el producto cerrado.
const queLleva = (filas: LineaCobro[]) => filas.map((l) => `${l.cantidad} ${enPlural(l.cantidad, l.presentacion.nombre).toLowerCase()}`).join(' + ');

interface CabeceraLineaProps { p: ProductoMadre; filas: LineaCobro[]; abierta: boolean; onAlternar: () => void; onEliminar: () => void }

export function CabeceraLinea({ p, filas, abierta, onAlternar, onEliminar }: CabeceraLineaProps) {
  const resumen = resumenDe(p, filas);
  const sinPrecio = filas.some((l) => l.precio === null);
  return (
    <div className={cn('flex items-center gap-2 md:border-b md:border-line/70 md:pb-2', abierta && 'border-b border-line/70 pb-2')}>
      <button type="button" tabIndex={-1} aria-expanded={abierta} onClick={onAlternar}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left md:pointer-events-none md:min-h-0">
        <span className="min-w-0 flex-1">
          <span className={cn('block text-base font-semibold leading-snug tracking-tight text-dark md:whitespace-normal md:break-words', abierta ? 'break-words' : 'truncate')}>{p.nombre}</span>
          {!abierta && <span className={cn('tabular block truncate text-xs md:hidden', sinPrecio ? 'font-medium text-gold-ink' : 'text-muted')}>{sinPrecio ? 'Sin precio' : queLleva(filas)}</span>}
          {resumen && <span className={cn('tabular text-xs text-muted', abierta ? 'block' : 'hidden md:block')}>{resumen}</span>}
        </span>
        <span className="tabular whitespace-nowrap text-base font-semibold tracking-tight text-dark md:text-lg"><CifraTabla monto={totalDeLineas(filas)} /></span>
        <ChevronDown size={18} className={cn('flex-none text-muted transition-transform duration-200 md:hidden', abierta && 'rotate-180')} aria-hidden />
      </button>
      <button type="button" aria-label={`Eliminar ${p.nombre} del ticket`} onClick={onEliminar}
        className={cn('size-11 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark md:grid lg:size-8', abierta ? 'grid' : 'hidden')}>
        <Trash2 size={16} aria-hidden />
      </button>
    </div>
  );
}
