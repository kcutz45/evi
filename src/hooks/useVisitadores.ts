/**
 * useVisitadores.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Visitadores de un proveedor: lista, guardar y quitar.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí se valida y se vuelve a cargar.
 *
 * DEPENDE DE: services/erp/visitadorService.ts, lib/visitadores.ts, useAsyncData
 * USADO EN:   components/erp/compras/proveedor/Visitadores.tsx
 * ---------------------------------------------------------------
 */
import { useState } from 'react';
import { validarVisitador, type ErroresVisitador } from '@/lib/visitadores';
import { archivarVisitador, guardarVisitador, listarVisitadores } from '@/services/erp/visitadorService';
import type { FormaVisitador, Visitador } from '@/types/visitadores';
import { useAsyncData } from './useAsyncData';

export type ResultadoVisitador = { ok: true } | { ok: false; errores: ErroresVisitador; general?: string };

export function useVisitadores(companyId: string, proveedorId: string) {
  const carga = useAsyncData<Visitador[]>(() => listarVisitadores(companyId, proveedorId), [], `${companyId}|${proveedorId}`);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (tarea: () => Promise<void>): Promise<ResultadoVisitador> => {
    setEnviando(true);
    try {
      await tarea();
      carga.recargar();
      return { ok: true };
    } catch (err) {
      return { ok: false, errores: {}, general: err instanceof Error ? err.message : 'No fue posible guardar.' };
    } finally {
      setEnviando(false);
    }
  };

  const guardar = async (id: string | null, forma: FormaVisitador): Promise<ResultadoVisitador> => {
    const v = validarVisitador(forma);
    return v.ok ? enviar(() => guardarVisitador(companyId, proveedorId, id, v.datos)) : { ok: false, errores: v.errores };
  };
  const quitar = (id: string) => enviar(() => archivarVisitador(companyId, id));

  return { ...carga, enviando, guardar, quitar };
}
