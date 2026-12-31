/**
 * useSueldos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los empleados y la fecha que se está marcando, con sus acciones.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta. Aquí va la clave de cada intento, si
 *            faltaron fondos y la última cuenta usada (se paga a varios seguidos).
 *
 * DEPENDE DE: services/erp/sueldoService.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   components/erp/sueldos/PantallaSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { sumarDias } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import { faltanFondos } from '@/lib/pagoProveedor';
import { apoyoComoGasto, DIAS_ATRAS_MARCAR } from '@/lib/sueldos';
import { registrarGasto } from '@/services/erp/gastoService';
import { anularPagoSueldo, cargarPagosEmpleado, cargarSueldos, corregirJornada, darAdelanto, fijarUbicacion, guardarEmpleado, marcarDia, pagarSueldo, quitarEmpleado } from '@/services/erp/sueldoService';
import type { Ubicacion } from '@/types/jornada';
import type { Empleado, FormaAdelanto, FormaApoyo, FormaEmpleado, FormaJornada, FormaPagoSueldo, PagoSueldo, ParteDia, TableroSueldos } from '@/types/sueldos';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

export function useSueldos(companyId: string) {
  const hoy = hoyGT();
  const [fecha, setFecha] = useState(hoy);
  const carga = useAsyncData<TableroSueldos | null>(() => cargarSueldos(companyId, fecha), null, `${companyId}|${fecha}`);
  const envio = useEnvio();
  const [sinFondos, setSinFondos] = useState(false);
  const [cuentaId, setCuentaId] = useState('');

  const guardar = async (paso: (clave: string) => Promise<unknown>) => {
    setSinFondos(false);
    const ok = await envio.enviar((clave) => paso(clave).catch((err: unknown) => { setSinFondos(faltanFondos(err)); throw err; }));
    // También si falló: otra persona pudo pagar o marcar mientras tanto.
    carga.recargar();
    return ok;
  };
  const pagando = (cuenta: string, paso: (clave: string) => Promise<unknown>) => { setCuentaId(cuenta); return guardar(paso); };
  return {
    // Las marcas de otra fecha no se muestran como si fueran de esta.
    ...carga, data: carga.data?.fecha === fecha ? carga.data : null,
    hoy, fecha, setFecha, desde: sumarDias(hoy, -DIAS_ATRAS_MARCAR), cuentaId,
    enviando: envio.enviando, errorEnvio: envio.error, sinFondos,
    limpiar: () => { envio.cerrarError(); setSinFondos(false); },
    marcar: (id: string, parte: ParteDia) => guardar(() => marcarDia(companyId, id, fecha, parte)),
    pagar: (e: Empleado, f: FormaPagoSueldo) => pagando(f.cuentaId, (clave) => pagarSueldo(companyId, clave, e, f, hoy)),
    adelantar: (id: string, f: FormaAdelanto) => pagando(f.cuentaId, (clave) => darAdelanto(companyId, clave, id, f)),
    pagarApoyo: (f: FormaApoyo) => pagando(f.cuentaId, (clave) => registrarGasto(companyId, clave, apoyoComoGasto(f, hoy))),
    anular: (pagoId: string, motivo: string) => guardar(() => anularPagoSueldo(companyId, pagoId, motivo)),
    guardarEmpleado: (f: FormaEmpleado, id?: string) => guardar(() => guardarEmpleado(companyId, f, id)),
    // Con jornadaId corrige esa; sin él agrega una en la fecha que se está viendo.
    corregir: (empleadoId: string, jornadaId: string | null, f: FormaJornada, quitar: boolean) =>
      guardar(() => corregirJornada(companyId, jornadaId ? { jornadaId } : { empleadoId, fecha }, f, quitar)),
    ubicar: (u: Ubicacion | null, radio: number) => guardar(() => fijarUbicacion(companyId, u, radio)),
    quitarEmpleado: (id: string) => guardar(() => quitarEmpleado(companyId, id)),
  };
}

export type Sueldos = ReturnType<typeof useSueldos>;

export const usePagosEmpleado = (companyId: string, empleadoId: string) =>
  useAsyncData<PagoSueldo[]>(() => cargarPagosEmpleado(companyId, empleadoId), [], `${companyId}|${empleadoId}`);
