/**
 * CuadriculaWidgets.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Acomoda los widgets: dos columnas en teléfono y cuatro en
 *            computadora. Al ajustar, cada uno se arrastra, cambia de tamaño
 *            o se quita, y los demás se reacomodan.
 *
 * POR QUÉ EXISTE: El dueño quiere diseñar su Dashboard como los widgets del
 *            teléfono (28-dic-2026).
 *
 * DEPENDE DE: hooks/useArrastre.ts, hooks/useDisenoPanel.ts, ./PintarWidget.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { GripVertical, Maximize2, Minimize2, X } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useAcomodo, useArrastre } from '@/hooks/useArrastre';
import type { DisenoPanel } from '@/hooks/useDisenoPanel';
import { tieneFigura } from '@/hooks/useFormaWidget';
import { cn } from '@/lib/cn';
import { otroTamano, WIDGETS, type ClaveWidget, type TamanoWidget, type WidgetPuesto } from '@/lib/widgetsPanel';
import { BotonFigura } from './BotonFigura';
import { PintarWidget, type DatosWidgets } from './PintarWidget';

export const CUADRICULA = 'grid grid-flow-dense grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4';
export const ANCHO: Record<TamanoWidget, string> = { chico: 'col-span-1', mediano: 'col-span-2', grande: 'col-span-2 lg:col-span-4' };
const BOTON = 'inline-flex h-11 min-w-11 flex-none items-center justify-center gap-1.5 rounded-tile text-xs font-medium text-dark transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-w-9';

interface ControlesProps { w: WidgetPuesto; diseno: DisenoPanel; vecino: (paso: 1 | -1) => ClaveWidget | undefined; onTomar: (k: ClaveWidget) => void }

function Controles({ w, diseno, vecino, onTomar }: ControlesProps) {
  const { nombre } = WIDGETS[w.clave];
  const [menor, mayor] = [otroTamano(w, -1, diseno.dispositivo), otroTamano(w, 1, diseno.dispositivo)];
  const tomar = (e: PointerEvent<HTMLButtonElement>) => {
    // Con el dedo, el navegador ata el gesto al botón; si el botón cambia de lugar, se perdería.
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    diseno.anotar();
    onTomar(w.clave);
  };
  const conTeclado = (e: KeyboardEvent) => {
    const paso = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : null;
    const otro = paso && vecino(paso);
    if (!paso) return;
    e.preventDefault();
    if (!otro) return;
    diseno.anotar();
    diseno.mover(w.clave, otro);
  };
  return (
    <div role="group" aria-label={`Ajustar ${nombre}`} className="flex items-center gap-0.5 rounded-card bg-surface ring-1 ring-line">
      <button type="button" onPointerDown={tomar} onKeyDown={conTeclado} aria-label={`Mover ${nombre}. Arrastre o use las flechas`} className={cn(BOTON, 'cursor-grab touch-none select-none')}><GripVertical size={18} aria-hidden /></button>
      <span className={cn('min-w-0 flex-1 truncate text-xs font-semibold', w.tamano === 'chico' && 'hidden xl:block')}>{nombre}</span>
      {menor && <button type="button" onClick={() => diseno.redimensionar(w.clave, -1)} aria-label={`Hacer más pequeño ${nombre}`} title="Más pequeño" className={BOTON}><Minimize2 size={17} aria-hidden /></button>}
      {mayor && <button type="button" onClick={() => diseno.redimensionar(w.clave, 1)} aria-label={`Hacer más grande ${nombre}`} title="Más grande" className={BOTON}><Maximize2 size={17} aria-hidden /></button>}
      {w.tamano !== 'chico' && tieneFigura(w.clave) && <BotonFigura clave={w.clave} nombre={nombre} className={BOTON} antesDeCambiar={diseno.anotar} />}
      <button type="button" onClick={() => diseno.quitar(w.clave)} aria-label={`Quitar ${nombre}`} className={cn(BOTON, 'ml-auto')}><X size={18} aria-hidden /></button>
    </div>
  );
}

// Al ajustar, lo de adentro no responde: tocarlo es para acomodar, no para entrar.
function Quieto({ activo, children }: { activo: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.toggleAttribute('inert', activo); }, [activo]);
  return <div ref={ref} className="min-h-0 min-w-0 flex-1">{children}</div>;
}

export function CuadriculaWidgets({ visibles, datos, diseno }: { visibles: WidgetPuesto[]; datos: DatosWidgets; diseno: DisenoPanel }) {
  const ref = useRef<HTMLDivElement>(null);
  const { moviendo, tomar } = useArrastre(diseno.mover);
  useAcomodo(ref, visibles.map((w) => `${w.clave}:${w.tamano}`).join());
  const puestos = visibles.map((w) => w.clave);
  return (
    <div ref={ref} className={cn(CUADRICULA, moviendo && 'cursor-grabbing select-none')}>
      {visibles.map((w, i) => (
        <div key={w.clave} data-widget={w.clave}
          className={cn('flex min-w-0 flex-col gap-1.5', ANCHO[w.tamano], moviendo === w.clave && 'relative z-10 rounded-sheet opacity-60 ring-2 ring-primary')}>
          {diseno.ajustando && <Controles w={w} diseno={diseno} vecino={(paso) => puestos[i + paso]} onTomar={tomar} />}
          <Quieto activo={diseno.ajustando}><PintarWidget w={w} puestos={puestos} datos={datos} /></Quieto>
        </div>
      ))}
    </div>
  );
}
