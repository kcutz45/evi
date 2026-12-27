/**
 * Sugerencias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Opciones para llenar un campo con un toque, debajo de él.
 *
 * POR QUÉ EXISTE: Categoría, marca y código interno se sugieren según el
 *            nombre del producto (dueño, 27-dic-2026).
 *
 * USADO EN:   components/erp/productos/PasoQueEs.tsx, MasOpcionesProducto.tsx
 * ---------------------------------------------------------------
 */
interface SugerenciasProps {
  texto: string;
  opciones: string[];
  enviando?: boolean;
  error?: string | null;
  onElegir: (opcion: string) => void;
}

export function Sugerencias({ texto, opciones, enviando, error, onElegir }: SugerenciasProps) {
  if (opciones.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">{texto}</span>
        {opciones.map((o) => (
          <button key={o} type="button" disabled={enviando} onClick={() => onElegir(o)}
            className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 lg:min-h-8">
            {o}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-xs font-medium text-gold-dark">{error}</p>}
    </div>
  );
}
