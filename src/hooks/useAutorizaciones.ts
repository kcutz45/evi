/**
 * useAutorizaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla Pendientes: las autorizaciones de la empresa
 *            (quien decide ve todas; los demás, las suyas) y aprobar o
 *            rechazar: { data, isLoading, error, decidir }.
 *
 * POR QUÉ EXISTE: Une services/erp/autorizacionService.ts con la
 *            pantalla. La base decide quién puede aprobar qué.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/autorizacionService.ts,
 *             fondosService.ts, pagoService.ts
 * USADO EN:   app/(erp)/pendientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { decidirAutorizacion, listarAutorizaciones } from '@/services/erp/autorizacionService';
import { entregarFondos } from '@/services/erp/fondosService';
import { listarCuentasParaPagar } from '@/services/erp/pagoService';
import type { CuentaDinero } from '@/types/facturas';
import type { ListaAutorizaciones } from '@/types/clientes';
import { useAsyncData } from './useAsyncData';

const VACIO: ListaAutorizaciones = { puedeDecidir: false, lista: [] };

// esDueno: solo él entrega fondos, así que solo para él se cargan las cuentas.
export function useAutorizaciones(companyId: string, esDueno: boolean) {
  const carga = useAsyncData(() => listarAutorizaciones(companyId), VACIO, companyId);
  const hayFondos = esDueno && carga.data.lista.some((a) => a.tipo === 'fondos' && a.estado === 'pendiente');
  const cuentas = useAsyncData<CuentaDinero[]>(() => (hayFondos ? listarCuentasParaPagar(companyId) : Promise.resolve([])), [], `${companyId}|${hayFondos}`);
  // La que se está decidiendo: solo esa tarjeta muestra «Guardando…».
  const [decidiendo, setDecidiendo] = useState<string | null>(null);

  // Devuelve el error para mostrarlo en la tarjeta, o null si salió bien.
  const responder = async (id: string, accion: () => Promise<void>): Promise<string | null> => {
    setDecidiendo(id);
    try {
      await accion();
      carga.recargar();
      cuentas.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No fue posible guardar la decisión.';
    } finally {
      setDecidiendo(null);
    }
  };

  const decidir = (id: string, aprobar: boolean, nota: string) => responder(id, () => decidirAutorizacion(id, aprobar, nota.trim()));
  const entregar = (id: string, desdeCuentaId: string, nota: string) => responder(id, () => entregarFondos(id, desdeCuentaId, nota.trim()));

  return { ...carga, decidiendo, decidir, entregar, cuentas: cuentas.data, errorCuentas: cuentas.error };
}
