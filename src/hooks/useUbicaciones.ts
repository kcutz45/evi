/**
 * useUbicaciones.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Bodegas y tiendas de la empresa: verlas, crearlas, cambiarles
 *            el nombre y decir desde cuáles se vende.
 *
 * POR QUÉ EXISTE: Solo existían «Tienda» y «Bodega», creadas al registrar la
 *            empresa; no había dónde agregar otras (dueño, 27-dic-2026).
 *
 * DEPENDE DE: services/erp/inventarioService.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   app/(erp)/inventario/ubicaciones/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { crearUbicacion, listarUbicaciones, ponerVendible, renombrarUbicacion } from '@/services/erp/inventarioService';
import type { Ubicacion } from '@/types/inventario';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

export function useUbicaciones(companyId: string) {
  const carga = useAsyncData<Ubicacion[]>(() => listarUbicaciones(companyId), [], companyId);
  const envio = useEnvio();
  const hacer = async (accion: () => Promise<void>) => {
    const ok = await envio.enviar(accion);
    if (ok) carga.recargar();
    return ok;
  };
  return {
    ...carga, enviando: envio.enviando, errorEnvio: envio.error, cerrarError: envio.cerrarError,
    crear: (nombre: string, vendible: boolean) => hacer(() => crearUbicacion(companyId, nombre.trim(), vendible)),
    renombrar: (id: string, nombre: string) => hacer(() => renombrarUbicacion(companyId, id, nombre.trim())),
    vender: (id: string, vendible: boolean) => hacer(() => ponerVendible(companyId, id, vendible)),
  };
}
