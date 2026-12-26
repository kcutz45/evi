/**
 * useClientes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista del módulo Clientes (primero los que deben) con su
 *            búsqueda, y crear un cliente nuevo con o sin NIT:
 *            { data, isLoading, error, texto, buscar, crear }.
 *
 * POR QUÉ EXISTE: Une services/erp/fiadoService.ts con la pantalla. La
 *            búsqueda espera a que se deje de escribir para no consultar
 *            con cada letra.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/fiadoService.ts, lib/fiado.ts
 * USADO EN:   app/(erp)/clientes/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { ESPERA_BUSQUEDA_VENTA_MS } from '@/lib/constants';
import { validarCliente } from '@/lib/fiado';
import { guardarCliente, listarCuentas } from '@/services/erp/fiadoService';
import type { CuentaCliente, FormaCliente } from '@/types/clientes';
import { useAsyncData } from './useAsyncData';

const VACIO: CuentaCliente[] = [];

export type ResultadoCliente = { ok: true; id: string } | { ok: false; error: string };

export function useClientes(companyId: string) {
  const [texto, setTexto] = useState('');
  const [consulta, setConsulta] = useState('');
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setConsulta(texto.trim()), ESPERA_BUSQUEDA_VENTA_MS);
    return () => clearTimeout(t);
  }, [texto]);
  const carga = useAsyncData(() => listarCuentas(companyId, consulta), VACIO, `${companyId}|${consulta}`);

  const crear = async (f: FormaCliente): Promise<ResultadoCliente> => {
    const v = validarCliente(f);
    if (!v.ok) return v;
    setGuardando(true);
    try {
      const id = await guardarCliente(companyId, null, v.datos);
      carga.recargar();
      return { ok: true, id };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'No fue posible guardar el cliente.' };
    } finally {
      setGuardando(false);
    }
  };

  return { ...carga, texto, buscar: setTexto, buscando: texto.trim() !== consulta, guardando, crear };
}
