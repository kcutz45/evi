/**
 * useCuentasDinero.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las cuentas de dinero de la empresa (Cajón, bancos, caja
 *            chica) con su saldo y los últimos movimientos; y las
 *            acciones de crear una cuenta, registrar un movimiento con
 *            su motivo y archivarla o recuperarla.
 *
 * POR QUÉ EXISTE: Para pagarle al proveedor desde el banco hace falta
 *            tener la cuenta; y todo cambio de saldo lleva qué pasó, para
 *            que cuadre con el banco y lo entienda el contador.
 *
 * DEPENDE DE: services/erp/pagoService.ts, lib/cuentasDinero.ts,
 *             lib/movimientosDinero.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   app/(erp)/caja/cuentas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { aPayloadCuenta, ordenarCuentas } from '@/lib/cuentasDinero';
import { aPayloadMovimiento } from '@/lib/movimientosDinero';
import { archivarCuenta, crearCuenta, listarCuentasConSaldo, listarMovimientos, registrarMovimiento } from '@/services/erp/pagoService';
import type { CuentaConSaldo, DatosCuenta, DatosMovimiento, Movimiento } from '@/types/facturas';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

interface DatosCuentas {
  cuentas: CuentaConSaldo[];
  movimientos: Movimiento[];
}

const VACIO: DatosCuentas = { cuentas: [], movimientos: [] };

async function cargar(companyId: string): Promise<DatosCuentas> {
  const cuentas = ordenarCuentas(await listarCuentasConSaldo(companyId));
  return { cuentas, movimientos: await listarMovimientos(companyId, cuentas) };
}

export function useCuentasDinero(companyId: string | null) {
  const carga = useAsyncData<DatosCuentas>(() => (companyId ? cargar(companyId) : Promise.resolve(VACIO)), VACIO, companyId ?? '');
  const envio = useEnvio();
  // Aparte: el error de un movimiento se ve dentro de su ventana, no en el aviso de la página.
  const envioMov = useEnvio();
  // true = quedó; la lista se vuelve a cargar con los saldos nuevos.
  const hacer = async (guardar: (clave: string) => Promise<unknown>) => {
    if (!companyId) return false;
    const ok = await envio.enviar(guardar);
    if (ok) carga.recargar();
    return ok;
  };
  const crear = (d: DatosCuenta) => hacer(() => crearCuenta(companyId ?? '', aPayloadCuenta(d)));
  const mover = async (c: CuentaConSaldo, d: DatosMovimiento) => {
    if (!companyId) return false;
    const ok = await envioMov.enviar((clave) => registrarMovimiento(companyId, clave, aPayloadMovimiento(c, d)));
    if (ok) carga.recargar();
    return ok;
  };
  const archivar = (c: CuentaConSaldo) => hacer(() => archivarCuenta(companyId ?? '', c.id, !c.archivada));
  // errorEnvio aparte: el de la carga pinta la lista; el del envío, un aviso.
  return { ...carga, enviando: envio.enviando, errorEnvio: envio.error, cerrarError: envio.cerrarError,
    moviendo: envioMov.enviando, errorMovimiento: envioMov.error, crear, mover, archivar };
}
