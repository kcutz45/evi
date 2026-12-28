/**
 * useSugerenciasCliente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que el cliente suele llevar y todavía no va en la venta.
 *
 * POR QUÉ EXISTE: Se consulta una vez por cliente; al agregar o quitar productos solo se
 *            vuelve a filtrar.
 *
 * DEPENDE DE: services/erp/sugerenciaClienteService.ts, hooks/useAsyncData.ts
 * USADO EN:   components/erp/vender/SugerenciasCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useAsyncData } from '@/hooks/useAsyncData';
import { existenciaTotal } from '@/lib/lineasMadre';
import { sugerenciasDeCliente, type Sugerencia } from '@/services/erp/sugerenciaClienteService';

const SIN_SUGERENCIAS: Sugerencia[] = [];
const VISIBLES = 6;

export function useSugerenciasCliente(companyId: string, clienteId: string, listaId: string | null, enTicket: string[]) {
  const clave = `${companyId}|${clienteId}|${listaId ?? ''}`;
  const { data, isLoading, error } = useAsyncData(() => sugerenciasDeCliente(companyId, clienteId, listaId), SIN_SUGERENCIAS, clave);
  // Sin existencia no se ofrece: no se podría agregar.
  const lista = data.filter((s) => !enTicket.includes(s.productoId) && existenciaTotal(s.producto) > 0).slice(0, VISIBLES);
  return { lista, isLoading, error };
}
