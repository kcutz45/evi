/**
 * CategoriasSugeridas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Categorías habituales del rubro que la empresa aún no tiene;
 *            al presionar una se crea y queda elegida en el producto.
 *
 * POR QUÉ EXISTE: Una empresa nueva encontraba la lista vacía al crear su
 *            primer producto (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/categorias.ts (sugeridasFaltantes, desde la página)
 * USADO EN:   components/erp/productos/PasoQueEs.tsx
 * ---------------------------------------------------------------
 */
import { Plus } from 'lucide-react';

export interface SugerenciasCategoria {
  nombres: string[];
  enviando: boolean;
  error: string | null;
  onElegir: (nombre: string) => void;
}

export function CategoriasSugeridas({ nombres, enviando, error, onElegir }: SugerenciasCategoria) {
  if (nombres.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted">Sugeridas para su negocio. Al elegir una, se crea.</p>
      <div className="flex flex-wrap gap-2">
        {nombres.map((n) => (
          <button key={n} type="button" disabled={enviando} onClick={() => onElegir(n)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 lg:min-h-9">
            <Plus size={14} aria-hidden /> {n}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-xs font-medium text-gold-dark">{error}</p>}
    </div>
  );
}
