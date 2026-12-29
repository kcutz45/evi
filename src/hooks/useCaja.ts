/**
 * useCaja.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado y acciones de la caja de la empresa activa: ver
 *            turno y pendientes por cuadrar, abrir caja, sacar o meter
 *            efectivo, cerrar a ciegas y cuadrar turnos cerrados.
 *
 * POR QUÉ EXISTE: La pantalla /caja solo pinta; este hook habla con
 *            services/erp/cajaService.ts, guarda claves de idempotencia
 *            en movimientos y recarga el resumen tras cada cambio.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/cajaService.ts,
 *             lib/conteoCaja.ts, lib/pagoProveedor.ts
 * USADO EN:   app/(erp)/caja/page.tsx, hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useRef, useState } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import { conteoParaEnviar } from '@/lib/conteoCaja';
import { faltanFondos } from '@/lib/pagoProveedor';
import type { CierreCaja, ResumenCaja } from '@/lib/ventaSchemas';
import {
  abrirCaja, cargarResumenCaja, cerrarCaja, cuadrarCaja, registrarMovimientoCaja,
} from '@/services/erp/cajaService';
import { anularVenta as anularVentaSrv } from '@/services/erp/ventaService';
import type { Conteo, MovimientoCajaPayload } from '@/types/ventas';
import { nuevoUuid } from '@/lib/uuid';

const VACIO: ResumenCaja = { caja: null, turno: null, porCuadrar: [] };

function useAccionCaja(recargar: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [sinFondos, setSinFondos] = useState(false);
  const cerrarError = useCallback(() => { setErrorAccion(null); setSinFondos(false); }, []);
  // Un doble Enter dispararía la acción dos veces: la segunda daría «caja ya cerrada» y
  // taparía el éxito de la primera. Mientras una corre, las demás se ignoran.
  const enCurso = useRef(false);
  const ejecutar = async <T,>(fn: () => Promise<T>, mensaje: string): Promise<T | null> => {
    if (enCurso.current) return null;
    enCurso.current = true;
    setOcupado(true);
    cerrarError();
    try {
      const res = await fn();
      recargar();
      return res;
    } catch (err) {
      setSinFondos(faltanFondos(err));
      setErrorAccion(err instanceof Error ? err.message : mensaje);
      return null;
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  };
  return { ocupado, errorAccion, sinFondos, cerrarError, ejecutar };
}

export function useCaja(companyId: string) {
  const resumen = useAsyncData(() => cargarResumenCaja(companyId), VACIO, companyId);
  const { ocupado, errorAccion, sinFondos, cerrarError, ejecutar } = useAccionCaja(resumen.recargar);
  const intentoMov = useRef({ firma: '', clave: '' });
  const { caja, turno } = resumen.data;

  const abrir = async (conteo: Conteo) =>
    Boolean(caja && (await ejecutar(() => abrirCaja(companyId, caja.id, conteoParaEnviar(conteo)), 'No fue posible abrir la caja.')) !== null);

  const moverEfectivo = async (mov: Omit<MovimientoCajaPayload, 'session_id'>) => {
    if (!turno) return false;
    const payload: MovimientoCajaPayload = { ...mov, session_id: turno.id };
    const firma = JSON.stringify(payload);
    // La clave se decide dentro de ejecutar: un doble toque ignorado no la cambia.
    const id = await ejecutar(() => {
      if (intentoMov.current.firma !== firma) intentoMov.current = { firma, clave: nuevoUuid() };
      return registrarMovimientoCaja(companyId, intentoMov.current.clave, payload);
    }, 'No fue posible guardar el movimiento.');
    if (id !== null) intentoMov.current = { firma: '', clave: '' };
    return id !== null;
  };

  const cerrar = async (conteo: Conteo): Promise<CierreCaja | null> =>
    (turno ? ejecutar(() => cerrarCaja(companyId, turno.id, conteoParaEnviar(conteo)), 'No fue posible cerrar la caja.') : null);

  const cuadrar = async (turnoId: string) =>
    (await ejecutar(() => cuadrarCaja(companyId, turnoId), 'No fue posible conciliar la caja.')) !== null;

  const anular = async (ventaId: string, motivo: string) =>
    (await ejecutar(() => anularVentaSrv(companyId, ventaId, motivo), 'No fue posible anular la venta.')) !== null;

  return {
    ...resumen, abrir, abriendo: ocupado, errorAbrir: errorAccion,
    moverEfectivo, cerrar, cuadrar, anular, ocupado, errorAccion, sinFondos, cerrarError,
  };
}
