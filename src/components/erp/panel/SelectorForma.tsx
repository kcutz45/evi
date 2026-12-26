/**
 * SelectorForma.tsx
 *
 * PROPÓSITO:  Botones para elegir cómo se ve un bloque: barras, línea, círculo o lista.
 * POR QUÉ EXISTE: Aparece en «Ajustar», junto a mover y ocultar.
 * DEPENDE DE: hooks/useFormaWidget.ts
 * USADO EN:   components/erp/panel/MarcoBloquePanel.tsx
 */
import { BarChart3, ChartPie, LineChart, List } from 'lucide-react';
import type { FormaWidget } from '@/hooks/useFormaWidget';
import { cn } from '@/lib/cn';

const FORMAS: Record<FormaWidget, { Icon: typeof List; nombre: string }> = {
  barras: { Icon: BarChart3, nombre: 'Barras' },
  linea: { Icon: LineChart, nombre: 'Línea' },
  circulo: { Icon: ChartPie, nombre: 'Círculo' },
  lista: { Icon: List, nombre: 'Lista' },
};

export interface EleccionForma {
  forma: FormaWidget;
  opciones: readonly FormaWidget[];
  elegir: (f: FormaWidget) => void;
}

export function SelectorForma({ nombre, eleccion }: { nombre: string; eleccion: EleccionForma }) {
  return (
    <div role="group" aria-label={`Cómo ver ${nombre}`} className="flex flex-wrap gap-1.5">
      {eleccion.opciones.map((o) => {
        const { Icon, nombre: texto } = FORMAS[o];
        const activa = o === eleccion.forma;
        return (
          <button key={o} type="button" aria-pressed={activa} onClick={() => eleccion.elegir(o)}
            className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8',
              activa ? 'bg-primary text-white' : 'bg-light text-dark ring-1 ring-line hover:bg-track')}>
            <Icon size={14} aria-hidden /> {texto}
          </button>
        );
      })}
    </div>
  );
}
