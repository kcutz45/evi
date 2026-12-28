/**
 * useFotosClientes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las fotos de los clientes de la lista, y la de uno solo con
 *            sus acciones: ponerla y quitarla.
 *
 * POR QUÉ EXISTE: Une services/erp/fotoClienteService.ts con Clientes. Si
 *            las fotos no cargan, se ven las iniciales: nunca frena la pantalla.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, lib/recortarFoto.ts, services/erp/fotoClienteService.ts
 * USADO EN:   app/(erp)/clientes/page.tsx, app/(erp)/clientes/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { recortarFoto } from '@/lib/recortarFoto';
import { fotosDeClientes, guardarFoto, quitarFoto } from '@/services/erp/fotoClienteService';
import { useAsyncData } from './useAsyncData';

const SIN_FOTOS: Record<string, string> = {};

export function useFotosClientes(companyId: string, ids: string[]): Record<string, string> {
  return useAsyncData(() => fotosDeClientes(companyId, ids), SIN_FOTOS, `${companyId}|${ids.join()}`).data;
}

export interface FotoDeCliente {
  url: string | null;
  guardando: boolean;
  error: string | null;
  // Devuelven true si se guardó.
  poner: (archivo: File) => Promise<boolean>;
  quitar: () => Promise<boolean>;
  limpiarError: () => void;
}

export function useFotoCliente(companyId: string, clienteId: string): FotoDeCliente {
  const { data, establecer } = useAsyncData(() => fotosDeClientes(companyId, [clienteId]), SIN_FOTOS, `${companyId}|${clienteId}`);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const con = async (paso: () => Promise<Record<string, string>>): Promise<boolean> => {
    setGuardando(true);
    setError(null);
    try {
      establecer(await paso());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible guardar la foto.');
      return false;
    } finally {
      setGuardando(false);
    }
  };

  return {
    url: data[clienteId] ?? null, guardando, error, limpiarError: () => setError(null),
    poner: (archivo) => con(async () => {
      const foto = await recortarFoto(archivo);
      await guardarFoto(companyId, clienteId, foto);
      // La copia local: se ve al instante.
      return { [clienteId]: URL.createObjectURL(foto) };
    }),
    quitar: () => con(async () => { await quitarFoto(companyId, clienteId); return {}; }),
  };
}
