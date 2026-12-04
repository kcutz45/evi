/**
 * useVista.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo ve cada usuario una pantalla de listas: en "lista"
 *            (una por fila, más fácil de leer) o en "cuadrícula" (más
 *            cosas a la vez en una pantalla grande).
 *
 * POR QUÉ EXISTE: Cada persona lee distinto. La elección se recuerda
 *            por pantalla en este dispositivo (localStorage), como la
 *            empresa activa; no hace falta guardarla en la base.
 *
 * USADO EN:   app/(erp)/productos/page.tsx, app/(erp)/productos/categorias/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Vista = 'lista' | 'cuadricula';

interface VistasState {
  vistas: Record<string, Vista>;
  elegir: (pantalla: string, vista: Vista) => void;
}

const useVistas = create<VistasState>()(
  persist(
    (set) => ({
      vistas: {},
      elegir: (pantalla, vista) => set((s) => ({ vistas: { ...s.vistas, [pantalla]: vista } })),
    }),
    { name: 'evi-vistas', storage: createJSONStorage(() => localStorage) },
  ),
);

export function useVista(pantalla: string, inicial: Vista) {
  const guardada = useVistas((s) => s.vistas[pantalla]);
  const elegir = useVistas((s) => s.elegir);
  // El servidor no ve localStorage: hasta montar se usa la inicial, así
  // el primer pintado coincide y no hay error de hidratación.
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    setMontado(true);
  }, []);
  return { vista: (montado && guardada) || inicial, elegir: (v: Vista) => elegir(pantalla, v) };
}
