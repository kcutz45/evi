/**
 * useProveedores.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista de proveedores de la empresa y las acciones:
 *            guardar (nuevo o editado) y archivar o recuperar.
 *
 * POR QUÉ EXISTE: La usan la pantalla de Proveedores y el primer paso de
 *            la recepción (elegir o crear al proveedor ahí mismo, sin
 *            salir del formulario).
 *
 * DEPENDE DE: services/erp/compraService.ts, lib/proveedores.ts,
 *             hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/compras/**
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { validarProveedor } from '@/lib/proveedores';
import { archivarProveedor, guardarProveedor, listarProveedores } from '@/services/erp/compraService';
import type { FormaProveedorDatos, Proveedor } from '@/types/compras';
import { useAsyncData } from './useAsyncData';

export type ErroresProveedor = Partial<Record<keyof FormaProveedorDatos, string>>;

// Resultado de guardar: el proveedor, o los errores por campo / general.
export type ResultadoProveedor = { ok: true; proveedor: Proveedor } | { ok: false; errores: ErroresProveedor; general?: string };

export function useProveedores(companyId: string | null) {
  const carga = useAsyncData<Proveedor[]>(
    () => (companyId ? listarProveedores(companyId) : Promise.resolve([])),
    [],
    companyId ?? '',
  );
  const [enviando, setEnviando] = useState(false);

  const guardar = async (id: string | null, datos: FormaProveedorDatos): Promise<ResultadoProveedor> => {
    const v = validarProveedor(datos);
    if (!v.ok) return { ok: false, errores: v.errores };
    if (!companyId) return { ok: false, errores: {} };
    setEnviando(true);
    try {
      const proveedor = await guardarProveedor(companyId, id, v.datos);
      carga.recargar();
      return { ok: true, proveedor };
    } catch (err) {
      return { ok: false, errores: {}, general: err instanceof Error ? err.message : 'No se pudo guardar.' };
    } finally {
      setEnviando(false);
    }
  };

  // Devuelve el mensaje de error, o null si salió bien.
  const archivar = async (id: string, archivar: boolean): Promise<string | null> => {
    if (!companyId) return null;
    try {
      await archivarProveedor(companyId, id, archivar);
      carga.recargar();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'No se pudo archivar.';
    }
  };

  return { ...carga, enviando, guardar, archivar };
}
