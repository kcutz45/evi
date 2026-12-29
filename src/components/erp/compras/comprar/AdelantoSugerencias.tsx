/**
 * AdelantoSugerencias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un adelanto de las sugerencias: las dos primeras que faltan en el ticket y el acceso a todas.
 *
 * POR QUÉ EXISTE: El dueño las quiere en la parte de arriba del ticket (29-dic-2026).
 *
 * DEPENDE DE: hooks/useSugeridosCompra.ts, FilaSugerida
 * USADO EN:   PasoPuntoCompra, TicketCompra
 * ---------------------------------------------------------------
 */
import { ChevronRight, Plus } from 'lucide-react';
import type { SugeridosDeCompra } from '@/hooks/useSugeridosCompra';
import type { Sugerido } from '@/lib/sugeridosCompra';
import type { Producto } from '@/types/catalogo';
import { textoSugerencia } from './FilaSugerida';

const A_LA_VISTA = 2;

function Fila({ s, nombre, onAgregar }: { s: Sugerido; nombre: string; onAgregar: () => void }) {
  return (
    <li className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-dark">{nombre}</p>
        <p className="tabular truncate text-xs text-muted">{textoSugerencia(s)}</p>
      </div>
      <button type="button" onClick={onAgregar} aria-label={`Agregar ${nombre} al ticket`}
        className="grid size-11 flex-none place-items-center rounded-tile bg-surface text-primary hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:size-9"><Plus size={17} aria-hidden /></button>
    </li>
  );
}

export function AdelantoSugerencias({ sugeridos: s, productos, compacto = false }: { sugeridos: SugeridosDeCompra; productos: Producto[]; compacto?: boolean }) {
  if (s.cargando || s.lista.length === 0) return null;
  // compacto: en teléfono, con productos ya puestos, solo el acceso; lo importante es lo que se compra.
  const faltan = compacto ? [] : [...s.reponer, ...s.habituales].filter((x) => !s.puestos.has(x.id));
  return (
    <section aria-label="Sugerencias de compra" className="flex flex-none flex-col gap-1.5 rounded-tile bg-primary-soft px-3 py-2">
      <button type="button" onClick={s.abrir}
        className="-mx-1 flex min-h-11 items-center justify-between gap-2 rounded-tile px-1 text-left text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-8">
        Sugerencias de compra <span className="inline-flex flex-none items-center gap-0.5">Ver {s.lista.length} <ChevronRight size={16} aria-hidden /></span>
      </button>
      {faltan.length > 0 && (
        <ul className="flex flex-col gap-1">
          {faltan.slice(0, A_LA_VISTA).map((x) => <Fila key={x.id} s={x} nombre={productos.find((p) => p.id === x.id)?.nombre ?? ''} onAgregar={() => s.agregar(x)} />)}
        </ul>
      )}
    </section>
  );
}
