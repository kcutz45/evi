/**
 * useAjustesImpresion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El papel y las copias de los tickets, guardados en este dispositivo.
 *
 * POR QUÉ EXISTE: Cada caja tiene su impresora: no se guarda en la base ni pasa a otros equipos.
 *
 * DEPENDE DE: zustand, lib/ajustesImpresion.ts
 * USADO EN:   components/erp/impresion/*, vender/Ticket80mm.tsx, caja/turno/VistaTicketPantalla.tsx
 * ---------------------------------------------------------------
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AJUSTES_IMPRESION, ajustesValidos, type AjustesImpresion } from '@/lib/ajustesImpresion';

interface ImpresionState extends AjustesImpresion { cambiar: (parte: Partial<AjustesImpresion>) => void }

export const useAjustesImpresion = create<ImpresionState>()(persist((set) => ({
  ...AJUSTES_IMPRESION,
  cambiar: (parte) => set(parte),
}), {
  name: 'evi-impresion', storage: createJSONStorage(() => localStorage),
  merge: (guardado, actual) => ({ ...actual, ...ajustesValidos(guardado) }),
}));
