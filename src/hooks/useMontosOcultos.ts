/**
 * useMontosOcultos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Esconder o mostrar los montos del Dashboard con el ojito, y
 *            recordarlo en este dispositivo.
 *
 * POR QUÉ EXISTE: El teléfono se abre frente a clientes y empleados.
 *
 * DEPENDE DE: zustand, lib/formatCurrency.ts
 * USADO EN:   components/erp/panel/*
 * ---------------------------------------------------------------
 */
'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatCurrency } from '@/lib/formatCurrency';

export const MONTO_OCULTO = 'Q ••••';

interface MontosState { ocultos: boolean; alternar: () => void }

export const useMontosOcultos = create<MontosState>()(persist((set) => ({
  ocultos: false,
  alternar: () => set((s) => ({ ocultos: !s.ocultos })),
}), { name: 'evi-montos-ocultos', storage: createJSONStorage(() => localStorage) }));

/** El monto como texto, o tapado si la persona lo escondió. */
export function useMonto(): (n: number) => string {
  const ocultos = useMontosOcultos((s) => s.ocultos);
  return (n) => (ocultos ? MONTO_OCULTO : formatCurrency(n));
}
