/**
 * useFormaWidget.ts
 *
 * PROPÓSITO:  Cómo prefiere ver la persona cada bloque del Panel: barras, línea,
 *             círculo o lista.
 * POR QUÉ EXISTE: Cada quien entiende mejor una forma distinta. Se guarda en el
 *             dispositivo; el orden y lo oculto siguen en la base (SQL 46).
 * DEPENDE DE: zustand (localStorage)
 * USADO EN:   components/erp/panel/*
 */
'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type FormaWidget = 'barras' | 'linea' | 'circulo' | 'lista';

interface FormasState {
  formas: Record<string, FormaWidget>;
  elegir: (clave: string, forma: FormaWidget) => void;
}

const useFormas = create<FormasState>()(
  persist(
    (set) => ({ formas: {}, elegir: (clave, forma) => set((s) => ({ formas: { ...s.formas, [clave]: forma } })) }),
    { name: 'evi-panel-formas', storage: createJSONStorage(() => localStorage) },
  ),
);

// Para «Cancelar» en el Dashboard: volver a las figuras de antes de ajustar.
export const formasDeAhora = () => useFormas.getState().formas;
export const volverAFormas = (formas: Record<string, FormaWidget>) => useFormas.setState({ formas });

// Los widgets que cambian de figura desde «Ajustar».
export const FORMAS = {
  ventas_mes: ['barras', 'linea'],
  mas_vendido: ['barras', 'circulo', 'lista'],
  rep_categorias: ['circulo', 'barras', 'lista'],
} as const satisfies Record<string, readonly [FormaWidget, ...FormaWidget[]]>;
export type WidgetConFigura = keyof typeof FORMAS;
export const tieneFigura = (clave: string): clave is WidgetConFigura => clave in FORMAS;

// La primera opción es la de fábrica.
export function useFormaWidget(clave: string, opciones: readonly [FormaWidget, ...FormaWidget[]]) {
  const guardada = useFormas((s) => s.formas[clave]);
  const elegir = useFormas((s) => s.elegir);
  const forma = guardada && opciones.includes(guardada) ? guardada : opciones[0];
  return { forma, opciones: opciones as readonly [FormaWidget, ...FormaWidget[]], elegir: (f: FormaWidget) => elegir(clave, f) };
}
