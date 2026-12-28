/**
 * BotonFigura.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cambia la figura de un widget: barras, línea, círculo o lista.
 *
 * POR QUÉ EXISTE: El dueño quiere elegir cómo se ve cada widget, además de
 *            su tamaño (28-dic-2026).
 *
 * DEPENDE DE: hooks/useFormaWidget.ts
 * USADO EN:   ./CuadriculaWidgets.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChartBarBig, ChartLine, ChartPie, List, type LucideIcon } from 'lucide-react';
import { FORMAS, useFormaWidget, type FormaWidget, type WidgetConFigura } from '@/hooks/useFormaWidget';

const FIGURA: Record<FormaWidget, { texto: string; Icon: LucideIcon }> = {
  barras: { texto: 'Barras', Icon: ChartBarBig }, linea: { texto: 'Línea', Icon: ChartLine },
  circulo: { texto: 'Círculo', Icon: ChartPie }, lista: { texto: 'Lista', Icon: List },
};

export function BotonFigura({ clave, nombre, className, antesDeCambiar }: { clave: WidgetConFigura; nombre: string; className: string; antesDeCambiar: () => void }) {
  const { forma, opciones, elegir } = useFormaWidget(clave, FORMAS[clave]);
  const siguiente = opciones[(opciones.indexOf(forma) + 1) % opciones.length] ?? opciones[0];
  const { texto, Icon } = FIGURA[forma];
  return (
    <button type="button" onClick={() => { antesDeCambiar(); elegir(siguiente); }} aria-label={`Figura de ${nombre}: ${texto}. Cambiar`} title={`Figura: ${texto}`} className={className}>
      <Icon size={17} aria-hidden />
    </button>
  );
}
