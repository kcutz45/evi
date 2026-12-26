/**
 * useTransferencias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La cola de transferencias y depósitos por confirmar:
 *            { data, isLoading, error, recargar, cola, guardando, revisar }.
 *
 * POR QUÉ EXISTE: Une services/erp/transferenciaService.ts con la pestaña
 *            «Transferencias» de /caja. Si quien entra no ve la caja, no
 *            se pide nada (activa = false) y la pestaña no aparece.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, lib/transferencias.ts, lib/constants.ts,
 *             services/erp/transferenciaService.ts
 * USADO EN:   app/(erp)/caja/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useRef, useState } from 'react';
import { MAX_LARGO_NOTA_TRANSFERENCIA, MOTIVO_MINIMO_NO_LLEGO } from '@/lib/constants';
import { separarCola } from '@/lib/transferencias';
import { listarTransferencias, revisarTransferencia } from '@/services/erp/transferenciaService';
import type { ResultadoRevision, TransferenciaEntrante } from '@/types/transferencias';
import { useAsyncData } from './useAsyncData';

const VACIA: TransferenciaEntrante[] = [];

export function useTransferencias(companyId: string, activa: boolean) {
  const carga = useAsyncData<TransferenciaEntrante[]>(
    () => (activa ? listarTransferencias(companyId) : Promise.resolve(VACIA)), VACIA, `${companyId}|${activa}`);
  const [guardando, setGuardando] = useState<string | null>(null);
  // Candado al instante: dos toques antes del siguiente render no mandan dos veces.
  const ocupado = useRef(false);
  const cola = useMemo(() => separarCola(carga.data), [carga.data]);

  // Devuelve el error para mostrarlo junto a la fila, o null si salió bien.
  const revisar = async (pagoId: string, resultado: ResultadoRevision, nota: string): Promise<string | null> => {
    const n = nota.trim();
    if (resultado === 'no_llego' && n.length < MOTIVO_MINIMO_NO_LLEGO) {
      return `Cuente qué viste en el banco (al menos ${MOTIVO_MINIMO_NO_LLEGO} letras).`;
    }
    if (n.length > MAX_LARGO_NOTA_TRANSFERENCIA) return `Deje la nota en ${MAX_LARGO_NOTA_TRANSFERENCIA} letras o menos.`;
    if (ocupado.current) return 'Espere: se está guardando otra revisión.';
    ocupado.current = true;
    setGuardando(pagoId);
    try {
      await revisarTransferencia(companyId, pagoId, resultado, n || null);
      carga.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No fue posible guardar la revisión.';
    } finally {
      ocupado.current = false;
      setGuardando(null);
    }
  };

  return { ...carga, cola, guardando, revisar };
}
