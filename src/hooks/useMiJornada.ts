/**
 * useMiJornada.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La jornada de quien tiene la sesión: marcar entrada y salida,
 *            confirmar pagos y comprobar la ubicación mientras trabaja.
 *
 * POR QUÉ EXISTE: La barra de arriba y «Mi jornada» muestran lo mismo: una
 *            sola copia. La comprobación solo corre con EVI abierto.
 *
 * DEPENDE DE: services/erp/jornadaService.ts, lib/ubicacion.ts
 * USADO EN:   components/erp/jornada/*
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';
import { create } from 'zustand';
import { avisoDeMarca } from '@/lib/jornadas';
import { pedirUbicacion, ubicacionPermitida, type FallaUbicacion } from '@/lib/ubicacion';
import { cargarMiJornada, confirmarRecibido, marcar } from '@/services/erp/jornadaService';
import type { MiJornada } from '@/types/jornada';

const REVISAR_CADA_MS = 30 * 60_000;

interface JornadaState {
  companyId: string | null;
  datos: MiJornada | null;
  cargado: boolean;
  enviando: boolean;
  errorCarga: string | null;
  error: string | null;
  aviso: string | null;
  // Por qué el teléfono no dio la ubicación en la última marca.
  falla: FallaUbicacion | null;
  cargar: (companyId: string) => Promise<void>;
  marcar: (tipo: 'entrada' | 'salida') => Promise<void>;
  confirmar: (pagoId: string) => Promise<void>;
  cerrarAviso: () => void;
}

const texto = (err: unknown) => (err instanceof Error ? err.message : 'Ocurrió un error inesperado.');

export const useMiJornada = create<JornadaState>()((set, get) => {
  const enviar = async (paso: (companyId: string) => Promise<string>) => {
    const { companyId, enviando } = get();
    if (!companyId || enviando) return;
    set({ enviando: true, error: null });
    try {
      const aviso = await paso(companyId);
      if (get().companyId === companyId) set({ aviso });
    } catch (err) {
      set({ error: texto(err) });
    } finally {
      await get().cargar(companyId);
      set({ enviando: false });
    }
  };
  return {
    companyId: null, datos: null, cargado: false, enviando: false, errorCarga: null, error: null, aviso: null, falla: null,
    cargar: async (companyId) => {
      // Al cambiar de empresa no puede quedar la jornada de la anterior.
      if (get().companyId !== companyId) set({ companyId, datos: null, cargado: false, error: null, falla: null });
      try {
        const datos = await cargarMiJornada(companyId);
        if (get().companyId === companyId) set({ datos, cargado: true, errorCarga: null });
      } catch (err) {
        if (get().companyId === companyId) set({ cargado: true, errorCarga: texto(err) });
      }
    },
    marcar: (tipo) => enviar(async (companyId) => {
      const { u, falla } = await pedirUbicacion();
      set({ falla });
      return avisoDeMarca(tipo, await marcar(companyId, tipo, u), falla);
    }),
    confirmar: (pagoId) => enviar(async (companyId) => { await confirmarRecibido(companyId, pagoId); return 'Pago confirmado.'; }),
    cerrarAviso: () => set({ aviso: null }),
  };
});

// Una sola vez, en el marco del ERP.
export function useVigilarJornada(companyId: string) {
  const cargar = useMiJornada((s) => s.cargar);
  const trabajando = useMiJornada((s) => s.companyId === companyId && Boolean(s.datos?.entrada));
  useEffect(() => { void cargar(companyId); }, [companyId, cargar]);
  useEffect(() => {
    if (!trabajando) return;
    const revisar = async () => {
      if (document.hidden || !(await ubicacionPermitida())) return;
      // Sin conexión no se molesta: la siguiente vuelta lo intenta otra vez.
      await marcar(companyId, 'revision', (await pedirUbicacion()).u).catch(() => undefined);
    };
    const reloj = setInterval(() => void revisar(), REVISAR_CADA_MS);
    return () => clearInterval(reloj);
  }, [companyId, trabajando]);
}
