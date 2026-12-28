/**
 * AgregarWidgets.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que todavía se puede agregar al Dashboard, por grupo, y
 *            volver al diseño original.
 *
 * POR QUÉ EXISTE: El dueño quiere que cada persona sume los datos y reportes
 *            que le sirven (28-dic-2026).
 *
 * DEPENDE DE: lib/widgetsPanel.ts, hooks/useDisenoPanel.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import { Plus, RotateCcw } from 'lucide-react';
import type { DisenoPanel } from '@/hooks/useDisenoPanel';
import { GRUPOS_WIDGET, WIDGETS, type ClaveWidget } from '@/lib/widgetsPanel';

const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function AgregarWidgets({ faltan, diseno }: { faltan: ClaveWidget[]; diseno: DisenoPanel }) {
  return (
    <section aria-label="Agregar al Dashboard" className="flex flex-col gap-4 rounded-sheet bg-surface p-4 ring-1 ring-line md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-dark md:text-lg">Agregar</h2>
          <p className="text-xs text-muted">El diseño se guarda en este dispositivo.</p>
        </div>
        {diseno.cambiado && (
          <button type="button" onClick={diseno.restablecer} className={`inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-xs font-semibold text-dark ring-1 ring-line hover:bg-light lg:min-h-9 ${FOCO}`}>
            <RotateCcw size={14} aria-hidden /> Diseño original
          </button>
        )}
      </div>
      {faltan.length === 0 && <p className="text-sm text-muted">Ya tiene todo en el Dashboard.</p>}
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-3">
        {GRUPOS_WIDGET.map((grupo) => {
          const claves = faltan.filter((k) => WIDGETS[k].grupo === grupo);
          return claves.length > 0 && (
            <div key={grupo}>
              <h3 className="text-xs font-medium text-muted">{grupo}</h3>
              <ul className="divide-y divide-line">
                {claves.map((k) => (
                  <li key={k}>
                    <button type="button" onClick={() => diseno.agregar(k)} aria-label={`Agregar ${WIDGETS[k].nombre}`} className={`flex min-h-14 w-full items-center gap-3 rounded-tile py-2 text-left hover:bg-light ${FOCO}`}>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-dark">{WIDGETS[k].nombre}</span><span className="block text-xs text-muted">{WIDGETS[k].que}</span></span>
                      <Plus size={18} className="flex-none text-primary" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
