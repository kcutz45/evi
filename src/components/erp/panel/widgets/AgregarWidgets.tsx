/**
 * AgregarWidgets.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Galería para agregar al Dashboard: se elige un widget, se ve cómo
 *            queda con sus datos, se cambia de tamaño y se agrega.
 *
 * POR QUÉ EXISTE: Va arriba y con vista previa (dueño, 28-dic-2026), como la galería de
 *            widgets del teléfono. Solo se dibuja el elegido: los reportes consultan
 *            a la base.
 *
 * DEPENDE DE: hooks/useDisenoPanel.ts, lib/widgetsPanel.ts, PintarWidget.tsx, Quieto.tsx
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { DisenoPanel } from '@/hooks/useDisenoPanel';
import { tieneFigura } from '@/hooks/useFormaWidget';
import { cn } from '@/lib/cn';
import { GRUPOS_WIDGET, tamanosDe, WIDGETS, type ClaveWidget, type TamanoWidget } from '@/lib/widgetsPanel';
import { Segmentado } from '../../Segmentado';
import { BotonFigura } from './BotonFigura';
import { PintarWidget, type DatosWidgets } from './PintarWidget';
import { Quieto } from './Quieto';

const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const NOMBRE_TAMANO: Record<TamanoWidget, string> = { chico: 'Chico', mediano: 'Mediano', grande: 'Grande' };
// El ancho que tendría ya puesto.
const ANCHO_PREVIO: Record<TamanoWidget, string> = { chico: 'w-1/2 lg:w-64', mediano: 'w-full lg:w-[32rem]', grande: 'w-full' };

// Teléfono: una fila que se desliza. PC: lista por grupo a la izquierda.
function Opciones({ faltan, elegida, onElegir }: { faltan: ClaveWidget[]; elegida: ClaveWidget; onElegir: (k: ClaveWidget) => void }) {
  return (
    <div role="radiogroup" aria-label="Qué agregar" className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 md:-mx-5 md:px-5 lg:mx-0 lg:max-h-96 lg:flex-col lg:gap-3 lg:overflow-y-auto lg:px-0.5">
      {GRUPOS_WIDGET.map((grupo) => {
        const claves = faltan.filter((k) => WIDGETS[k].grupo === grupo);
        return claves.length > 0 && (
          <div key={grupo} className="contents lg:block">
            <p className="hidden px-3 pb-1 text-xs text-muted lg:block">{grupo}</p>
            {claves.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={k === elegida} onClick={() => onElegir(k)}
                className={cn('min-h-11 flex-none whitespace-nowrap rounded-tile px-3 text-left text-sm transition-colors lg:block lg:min-h-9 lg:w-full', FOCO,
                  k === elegida ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-dark ring-1 ring-line hover:bg-track lg:ring-0')}>
                {WIDGETS[k].nombre}
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}

interface VistaPreviaProps { clave: ClaveWidget; puestos: ClaveWidget[]; datos: DatosWidgets; diseno: DisenoPanel }

function VistaPrevia({ clave, puestos, datos, diseno }: VistaPreviaProps) {
  const [preferido, setPreferido] = useState<TamanoWidget>('mediano');
  const { nombre, que } = WIDGETS[clave];
  const tamanos = tamanosDe(clave, diseno.dispositivo);
  const tamano = tamanos.find((t) => t === preferido) ?? tamanos[tamanos.length - 1] ?? 'chico';
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0"><span className="block text-base font-semibold text-dark">{nombre}</span><span className="block text-sm text-muted">{que}</span></p>
        <Button variant="soft" className="flex-none" icon={<Plus size={16} aria-hidden />} aria-label={`Agregar ${nombre}`} onClick={() => diseno.agregar(clave, tamano)}>Agregar</Button>
      </div>
      <div className="flex items-center gap-2">
        <Segmentado etiqueta="Tamaño" opciones={tamanos.map((valor) => ({ valor, texto: NOMBRE_TAMANO[valor] }))} valor={tamano} onCambiar={setPreferido} />
        {tamano !== 'chico' && tieneFigura(clave) && <BotonFigura clave={clave} nombre={nombre} antesDeCambiar={diseno.anotar}
          className={cn('grid size-11 flex-none place-items-center rounded-tile text-dark ring-1 ring-line hover:bg-track', FOCO)} />}
      </div>
      <div aria-label={`Así se verá ${nombre}`} role="group" className="max-h-80 overflow-hidden rounded-card bg-light p-3 md:p-4 lg:max-h-96">
        <div className={cn('flex max-w-full transition-all duration-200', ANCHO_PREVIO[tamano])}><Quieto activo><PintarWidget w={{ clave, tamano }} puestos={puestos} datos={datos} /></Quieto></div>
      </div>
    </div>
  );
}

export function AgregarWidgets({ faltan, puestos, datos, diseno }: Omit<VistaPreviaProps, 'clave'> & { faltan: ClaveWidget[] }) {
  const [elegida, setElegida] = useState<ClaveWidget | null>(null);
  // Al agregarlo deja de faltar: sigue el primero que quede.
  const clave = faltan.find((k) => k === elegida) ?? faltan[0];
  return (
    <section aria-label="Agregar al Dashboard" className="flex flex-col gap-3 rounded-sheet bg-surface p-4 ring-1 ring-line md:p-5">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight text-dark md:text-lg">Agregar</h2>
        {diseno.cambiado && (
          <button type="button" onClick={diseno.restablecer} className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-tile px-2 text-xs font-medium text-muted hover:text-dark lg:min-h-9', FOCO)}>
            <RotateCcw size={14} aria-hidden /> Diseño original
          </button>
        )}
      </div>
      {!clave ? <p className="text-sm text-muted">Ya tiene todo en el Dashboard.</p> : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
          <Opciones faltan={faltan} elegida={clave} onElegir={setElegida} />
          <VistaPrevia clave={clave} puestos={puestos} datos={datos} diseno={diseno} />
        </div>
      )}
    </section>
  );
}
