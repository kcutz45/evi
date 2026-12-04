/**
 * useEmpresaActiva.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Recuerda en qué empresa está trabajando el usuario.
 *
 * POR QUÉ EXISTE: Cada pantalla del ERP muestra UNA empresa a la vez
 *            (ERP_ESTUDIO §3.1). Todas leen la elegida de aquí, y la
 *            elección sobrevive a recargar la página (localStorage).
 *            Solo guarda el id: los permisos los valida el servidor.
 *
 * DEPENDE DE: zustand
 * USADO EN:   hooks/useEmpresas.ts
 * ---------------------------------------------------------------
 */
'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface EmpresaActivaState {
  empresaId: string | null;
  elegir: (empresaId: string | null) => void;
}

export const useEmpresaActiva = create<EmpresaActivaState>()(
  persist(
    (set) => ({
      empresaId: null,
      elegir: (empresaId) => set({ empresaId }),
    }),
    { name: 'evi-empresa-activa', storage: createJSONStorage(() => localStorage) },
  ),
);
