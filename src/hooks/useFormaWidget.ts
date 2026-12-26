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

// La primera opción es la de fábrica.
export function useFormaWidget(clave: string, opciones: readonly [FormaWidget, ...FormaWidget[]]) {
  const guardada = useFormas((s) => s.formas[clave]);
  const elegir = useFormas((s) => s.elegir);
  const forma = guardada && opciones.includes(guardada) ? guardada : opciones[0];
  return { forma, opciones, elegir: (f: FormaWidget) => elegir(clave, f) };
}
