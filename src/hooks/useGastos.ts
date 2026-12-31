/**
 * useGastos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El mes de gastos que se está viendo y sus acciones: registrar,
 *            anular y manejar los gastos fijos.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí va la clave de cada intento y
 *            si el gasto no se guardó por falta de fondos.
 *
 * DEPENDE DE: services/erp/gastoService.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   components/erp/gastos/PantallaGastos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { inicioDeMesGT, moverMes } from '@/lib/dates';
import { faltanFondos } from '@/lib/pagoProveedor';
import { anularGasto, cargarMesDeGastos, guardarFijo, quitarFijo, registrarGasto } from '@/services/erp/gastoService';
import type { FormaFijo, FormaGasto, GastoFijo, MesDeGastos } from '@/types/gastos';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

export function useGastos(companyId: string) {
  const [mes, setMes] = useState(() => inicioDeMesGT());
  const carga = useAsyncData<MesDeGastos | null>(() => cargarMesDeGastos(companyId, mes), null, `${companyId}|${mes}`);
  const envio = useEnvio();
  const [sinFondos, setSinFondos] = useState(false);

  const guardar = async (paso: (clave: string) => Promise<unknown>) => {
    setSinFondos(false);
    const ok = await envio.enviar((clave) => paso(clave).catch((err: unknown) => { setSinFondos(faltanFondos(err)); throw err; }));
    if (ok) carga.recargar();
    return ok;
  };
  return {
    ...carga, mes, esMesActual: mes >= inicioDeMesGT(), mover: (n: number) => setMes((m) => moverMes(m, n)),
    enviando: envio.enviando, errorEnvio: envio.error, sinFondos,
    limpiar: () => { envio.cerrarError(); setSinFondos(false); },
    registrar: (f: FormaGasto, fijo?: GastoFijo) => guardar((clave) => registrarGasto(companyId, clave, f, fijo)),
    anular: (id: string, motivo: string) => guardar(() => anularGasto(companyId, id, motivo)),
    guardarFijo: (f: FormaFijo, id?: string) => guardar(() => guardarFijo(companyId, f, id)),
    quitarFijo: (id: string) => guardar(() => quitarFijo(companyId, id)),
  };
}

export type Gastos = ReturnType<typeof useGastos>;
