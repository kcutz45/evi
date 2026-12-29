/**
 * useFaltantes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado de la hoja «Lo que no llegó» y la lista de faltantes de un proveedor con
 *            su saldo a favor.
 *
 * POR QUÉ EXISTE: Paso 1 de docs/ESTUDIO_FALTANTES_POR_RUBRO.md.
 *
 * DEPENDE DE: lib/faltantes.ts, hooks/useEnvio.ts, services/erp/{faltantesService,pagoService}.ts
 * USADO EN:   components/erp/compras/faltantes/*, app/(erp)/compras/proveedores/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { aPayloadFaltante, DATOS_FALTANTE, faltaEnFaltante, lineasFaltantes, montosFaltante, saldoAFavor, type DatosFaltante } from '@/lib/faltantes';
import { listarFaltantes, resolverFaltante } from '@/services/erp/faltantesService';
import { listarCuentas } from '@/services/erp/pagoService';
import type { Producto } from '@/types/catalogo';
import type { FaltanteResuelto } from '@/types/faltantes';
import type { CuentaDinero } from '@/types/facturas';
import type { Pedido } from '@/types/pedidos';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

const SIN_CUENTAS: CuentaDinero[] = [];
const NINGUNO: FaltanteResuelto[] = [];

// Lo guardado, tal como quedó en la base; null si no se pudo volver a leer.
async function leerResuelto(companyId: string, id: string): Promise<FaltanteResuelto | null> {
  try {
    return (await listarFaltantes(companyId)).find((f) => f.id === id) ?? null;
  } catch {
    return null;
  }
}

export function useResolverFaltante(companyId: string, pedido: Pedido, porVariante: Map<string, Producto>) {
  const [lineas, setLineas] = useState(() => lineasFaltantes(pedido, porVariante));
  const [datos, setDatos] = useState<DatosFaltante>(DATOS_FALTANTE);
  const [listo, setListo] = useState<{ resuelto: FaltanteResuelto | null } | null>(null);
  const cuentas = useAsyncData<CuentaDinero[]>(() => listarCuentas(companyId), SIN_CUENTAS, companyId);
  const envio = useEnvio();
  const montos = montosFaltante(pedido, lineas);
  const guardar = () => envio.enviar(async (clave) => {
    const id = await resolverFaltante(companyId, clave, aPayloadFaltante(pedido.id, lineas, datos));
    setListo({ resuelto: await leerResuelto(companyId, id) });
  });
  return {
    lineas, datos, montos, listo, cuentas: cuentas.data, errorCuentas: cuentas.error, falta: faltaEnFaltante(lineas, datos, montos),
    enviando: envio.enviando, error: envio.error, guardar,
    cambiar: (c: Partial<DatosFaltante>) => { envio.cerrarError(); setDatos((d) => ({ ...d, ...c })); },
    cambiarCantidad: (lineaId: string, cantidad: string) => {
      envio.cerrarError();
      setLineas((ls) => ls.map((l) => (l.linea.id === lineaId ? { ...l, cantidad } : l)));
    },
  };
}

export type FormaFaltantes = ReturnType<typeof useResolverFaltante>;

export function useFaltantesProveedor(companyId: string, proveedorId: string, puede: boolean) {
  const carga = useAsyncData<FaltanteResuelto[]>(
    async () => (puede ? (await listarFaltantes(companyId)).filter((f) => f.proveedorId === proveedorId) : NINGUNO), NINGUNO, `${companyId}|${proveedorId}|${puede}`);
  return { ...carga, saldo: saldoAFavor(carga.data) };
}
