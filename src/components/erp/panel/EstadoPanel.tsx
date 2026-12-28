/**
 * EstadoPanel.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Estados de carga (esqueleto con el mismo acomodo que
 *            eligió la persona) y error con «Reintentar» para el Panel real.
 *
 * POR QUÉ EXISTE: Punto 89 de docs/ANTIGRAVITY_TAREAS.md: evita saltos
 *            de layout al cargar y mantiene PanelInicio.tsx corto.
 *
 * DEPENDE DE: components/ui/Button.tsx, ./widgets/CuadriculaWidgets.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import type { TamanoWidget, WidgetPuesto } from '@/lib/widgetsPanel';
import { ANCHO, CUADRICULA } from './widgets/CuadriculaWidgets';

const ALTO: Record<TamanoWidget, string> = { chico: 'h-28', mediano: 'h-52', grande: 'h-52' };

export function EsqueletoPanel({ lista }: { lista: WidgetPuesto[] }) {
  return (
    <div role="status" aria-label="Cargando el Dashboard" className={CUADRICULA}>
      {lista.map((w) => <div key={w.clave} className={cn('animate-pulse rounded-sheet bg-track', ANCHO[w.tamano], ALTO[w.tamano])} />)}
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
