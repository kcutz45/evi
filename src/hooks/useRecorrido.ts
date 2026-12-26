/**
 * useRecorrido.ts
 *
 * PROPÓSITO:  Estado del recorrido guiado: en qué parada va y quién ya lo vio.
 * POR QUÉ EXISTE: Sigue abierto al cambiar de pantalla y se abre solo la primera
 *             vez de cada persona en el dispositivo, no en cada ingreso.
 * DEPENDE DE: zustand (localStorage: solo quién ya lo vio)
 * USADO EN:   components/erp/recorrido/RecorridoErp.tsx, components/erp/guia/PantallaGuia.tsx
 */
'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface RecorridoState {
  paso: number | null;
  vistos: string[];
  ir: (paso: number) => void;
  iniciar: () => void;
  terminar: (userId: string) => void;
}

export const useRecorrido = create<RecorridoState>()(
  persist(
    (set) => ({
      paso: null,
      vistos: [],
      ir: (paso) => set({ paso }),
      iniciar: () => set({ paso: 0 }),
      terminar: (userId) => set((s) => ({ paso: null, vistos: s.vistos.includes(userId) ? s.vistos : [...s.vistos, userId] })),
    }),
    { name: 'evi-recorrido', storage: createJSONStorage(() => localStorage), partialize: ({ vistos }) => ({ vistos }) },
  ),
);
