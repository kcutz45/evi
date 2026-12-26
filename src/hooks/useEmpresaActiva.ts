/**
 * useEmpresaActiva.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Recuerda en qué empresa está trabajando cada usuario.
 *
 * POR QUÉ EXISTE: Cada pantalla del ERP muestra UNA empresa a la vez
 *            (ERP_ESTUDIO §3.1). Todas leen la elegida de aquí, y la
 *            elección sobrevive a recargar la página (localStorage).
 *            Se guarda por usuario: en un aparato compartido, la empresa
 *            de uno no debe abrirse al entrar otro. Solo guarda el id: los permisos los valida el servidor.
 *
 * DEPENDE DE: zustand
 * USADO EN:   hooks/useEmpresas.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface EmpresaActivaState {
  porUsuario: Record<string, string>;
  elegir: (userId: string, empresaId: string) => void;
}

const useGuardadas = create<EmpresaActivaState>()(
  persist(
    (set) => ({
      porUsuario: {},
      elegir: (userId, empresaId) => set((s) => ({ porUsuario: { ...s.porUsuario, [userId]: empresaId } })),
    }),
    // Llave nueva: la anterior guardaba una sola empresa para todo el dispositivo.
    { name: 'evi-empresa-por-usuario', storage: createJSONStorage(() => localStorage) },
  ),
);

export function useEmpresaActiva(userId: string) {
  const empresaId = useGuardadas((s) => s.porUsuario[userId] ?? null);
  const guardar = useGuardadas((s) => s.elegir);
  const elegir = useCallback((id: string) => { if (userId) guardar(userId, id); }, [userId, guardar]);
  return { empresaId, elegir };
}
