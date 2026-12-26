/**
 * EstadoPanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Estados de carga (esqueleto con la misma forma de 4 cifras
 *            + 2 columnas) y error con «Reintentar» para el Panel real.
 *
 * POR QUÉ EXISTE: Punto 89 de docs/ANTIGRAVITY_TAREAS.md: evita saltos
 *            de layout al cargar y mantiene PanelInicio.tsx corto.
 *
 * DEPENDE DE: components/ui/Button.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { Button } from '@/components/ui/Button';

export function EsqueletoPanel() {
  return (
    <div role="status" aria-label="Cargando el panel" className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-sheet bg-surface ring-1 ring-line" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-sheet bg-surface ring-1 ring-line" />
        ))}
      </div>
    </div>
  );
}

export function ErrorPanel({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2.5 rounded-card bg-gold-soft p-4 ring-1 ring-gold md:p-5">
      <p className="text-sm font-semibold text-gold-ink">No fue posible cargar el panel</p>
      <p className="text-xs text-gold-ink/90">{mensaje}</p>
      <Button type="button" variant="soft" onClick={onReintentar}>Reintentar</Button>
    </div>
  );
}
