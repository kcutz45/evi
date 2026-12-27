/**
 * useFormatoDatos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El formato de datos de la empresa: { formato, isLoading, error,
 *            recargar, guardar, guardando, errorGuardar }.
 *
 * POR QUÉ EXISTE: Lo usan la pantalla de formato, su aviso y «Nuevo producto»
 *            (el próximo código). Con companyId null no consulta.
 *
 * DEPENDE DE: services/erp/formatoDatosService.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/formato/page.tsx, productos/nuevo/page.tsx,
 *             components/erp/formato/AvisoFormato.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { CambioFormato, FormatoDatos } from '@/lib/formatoDatos';
import { cargarFormato, guardarFormato } from '@/services/erp/formatoDatosService';
import { useAsyncData } from './useAsyncData';

export function useFormatoDatos(companyId: string | null) {
  const { data, isLoading, error, recargar } = useAsyncData<FormatoDatos | null>(
    () => (companyId ? cargarFormato(companyId) : Promise.resolve(null)), null, companyId ?? '',
  );
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  const guardar = async (cambio: CambioFormato): Promise<boolean> => {
    if (!companyId || guardando) return false;
    setGuardando(true);
    setErrorGuardar(null);
    try {
      await guardarFormato(companyId, cambio);
      recargar();
      return true;
    } catch (err) {
      setErrorGuardar(err instanceof Error ? err.message : 'No fue posible guardar.');
      return false;
    } finally {
      setGuardando(false);
    }
  };
  return { formato: data, isLoading, error, recargar, guardar, guardando, errorGuardar };
}
