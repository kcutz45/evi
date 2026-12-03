/**
 * useBarraCompacta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Si la barra lateral del ERP va ancha (con nombres) o
 *            compacta (solo íconos), guardado en este navegador.
 *
 * POR QUÉ EXISTE: En PC las tablas (inventario, compras, Kardex) piden
 *            todo el ancho: achicar la barra deja ~190 px más. Se
 *            recuerda entre pantallas y al volver a entrar.
 *
 * USADO EN:   components/erp/BarraErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface BarraState {
  compacta: boolean;
  alternar: () => void;
}

const useBarra = create<BarraState>()(
  persist(
    (set) => ({ compacta: false, alternar: () => set((s) => ({ compacta: !s.compacta })) }),
    { name: 'evi-barra', storage: createJSONStorage(() => localStorage) },
  ),
);

export function useBarraCompacta() {
  const { compacta, alternar } = useBarra();
  // Hasta montar se pinta ancha, igual que en el servidor (sin error de hidratación).
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    setMontado(true);
  }, []);
  return { compacta: montado && compacta, alternar };
}
