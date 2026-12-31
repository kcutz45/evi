/**
 * useConfiguracion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que el Dueño cambia de su negocio: nombre, NIT y ubicación.
 *
 * POR QUÉ EXISTE: La ubicación solo se podía fijar desde Sueldos.
 *
 * DEPENDE DE: services/erp/empresaService.ts, services/erp/sueldoService.ts
 * USADO EN:   components/erp/configuracion/PantallaConfiguracion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { hoyGT } from '@/lib/dates';
import { actualizarEmpresa } from '@/services/erp/empresaService';
import { cargarSueldos, fijarUbicacion } from '@/services/erp/sueldoService';
import type { DatosNegocio } from '@/types/erp';
import type { Ubicacion } from '@/types/jornada';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

export function useConfiguracion(companyId: string, esDueno: boolean) {
  const { recargar: recargarEmpresas } = useEmpresaActual();
  // Metros a la redonda ya fijados; solo el Dueño los cambia, así que solo a él se le piden.
  const { data: lugar, isLoading, error, recargar } = useAsyncData<number | null>(
    () => (esDueno ? cargarSueldos(companyId, hoyGT()).then((t) => t.lugar) : Promise.resolve(null)), null, `${companyId}|${esDueno}`);
  const envio = useEnvio();
  const guardar = async (paso: () => Promise<void>, despues: () => void) => {
    const ok = await envio.enviar(paso);
    if (ok) despues();
    return ok;
  };
  return {
    lugar, isLoading, error, recargar, enviando: envio.enviando, errorEnvio: envio.error, limpiar: envio.cerrarError,
    guardarDatos: (d: DatosNegocio) => guardar(() => actualizarEmpresa(companyId, d), recargarEmpresas),
    ubicar: (u: Ubicacion | null, radio: number) => guardar(() => fijarUbicacion(companyId, u, radio), recargar),
  };
}

export type Configuracion = ReturnType<typeof useConfiguracion>;
