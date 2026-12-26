/**
 * useCuentaCliente.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La cuenta de un cliente: lo que debe venta por venta, sus
 *            abonos, y las acciones de esa pantalla (abonar, completar
 *            sus datos y, el Dueño, ponerle límite de fiado).
 *
 * POR QUÉ EXISTE: Une services/erp/fiadoService.ts con la pantalla. El
 *            abono lleva una clave de intento: el mismo abono reintentado
 *            usa la misma (no se cobra dos veces); uno distinto, otra.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, lib/uuid.ts, lib/fiado.ts,
 *             services/erp/fiadoService.ts, services/erp/pagoService.ts
 * USADO EN:   app/(erp)/clientes/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { nuevoUuid } from '@/lib/uuid';
import { cuentasParaAbono, sumarMontos, validarAbono, validarCliente, validarCredito, type FormaAbono, type FormaCredito } from '@/lib/fiado';
import { estadoDeCuenta, guardarCliente, ponerCredito, registrarAbono } from '@/services/erp/fiadoService';
import { listarCuentas as listarCuentasDinero } from '@/services/erp/pagoService';
import type { CuentaDinero } from '@/types/facturas';
import type { EstadoCuenta, FormaCliente, NuevoAbono } from '@/types/clientes';
import { useAsyncData } from './useAsyncData';

const SIN_CUENTAS: CuentaDinero[] = [];
const mensaje = (err: unknown, texto: string) => (err instanceof Error ? err.message : texto);

// Clave de intento y la huella del abono que la usó: el mismo abono
// reintentado usa la misma clave; otro monto, forma o cuenta, una nueva.
function useClaveAbono() {
  const intento = useRef<{ clave: string; huella: string } | null>(null);
  const claveDe = (a: NuevoAbono): string => {
    const huella = [a.clienteId, a.monto.toFixed(2), a.forma, a.cuentaId ?? '', a.referencia ?? ''].join('|');
    if (intento.current?.huella !== huella) intento.current = { clave: nuevoUuid(), huella };
    return intento.current.clave;
  };
  return { claveDe, olvidar: () => { intento.current = null; } };
}

export function useCuentaCliente(companyId: string, clienteId: string) {
  const carga = useAsyncData<EstadoCuenta | null>(() => estadoDeCuenta(companyId, clienteId), null, `${companyId}|${clienteId}`);
  const cuentas = useAsyncData(() => listarCuentasDinero(companyId), SIN_CUENTAS, companyId);
  const { claveDe, olvidar } = useClaveAbono();
  const [guardando, setGuardando] = useState(false);
  const debe = sumarMontos(carga.data?.pendientes.map((v) => v.pendiente) ?? []);

  const guardarCon = async (paso: () => Promise<unknown>, texto: string): Promise<string | null> => {
    setGuardando(true);
    try {
      await paso();
      carga.recargar();
      return null;
    } catch (err) {
      return mensaje(err, texto);
    } finally {
      setGuardando(false);
    }
  };

  // Devuelven el error para mostrarlo en la hoja, o null si salió bien.
  const abonar = async (f: FormaAbono): Promise<string | null> => {
    const v = validarAbono(clienteId, debe, f);
    if (!v.ok) return v.error;
    const clave = claveDe(v.datos);
    const error = await guardarCon(() => registrarAbono(companyId, clave, v.datos), 'No fue posible guardar el abono.');
    if (!error) olvidar();
    return error;
  };

  const guardarDatos = (f: FormaCliente) => {
    const v = validarCliente(f);
    return v.ok ? guardarCon(() => guardarCliente(companyId, clienteId, v.datos), 'No fue posible guardar el cliente.')
      : Promise.resolve(v.error);
  };

  const cambiarCredito = (f: FormaCredito) => {
    const v = validarCredito(f);
    return v.ok ? guardarCon(() => ponerCredito(companyId, clienteId, v.datos), 'No fue posible cambiar el crédito.')
      : Promise.resolve(v.error);
  };

  return { ...carga, debe, cuentasDinero: cuentasParaAbono(cuentas.data), errorCuentas: cuentas.error, enviando: guardando, abonar, guardarDatos, cambiarCredito };
}
