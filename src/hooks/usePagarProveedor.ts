/**
 * usePagarProveedor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pagarle a un proveedor desde la hoja «Pagar a …»: carga lo
 *            que se le debe y las cuentas, guarda con pay_supplier y, si
 *            pasa el límite, pide el permiso del Dueño y espera.
 *
 * POR QUÉ EXISTE: Une services/erp/porPagarService.ts con la hoja. El pago
 *            lleva una clave de intento: el mismo pago reintentado (o el
 *            mismo esperando permiso) usa la misma; uno distinto, otra.
 *
 * DEPENDE DE: hooks/useAsyncData.ts, lib/pagoProveedor.ts, lib/porPagar.ts,
 *             lib/uuid.ts, services/erp/porPagarService.ts,
 *             services/erp/pagoService.ts
 * USADO EN:   components/erp/compras/porPagar/HojaPagarProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { faltanFondos, huellaPago, permisoCaido, permisoPendiente, pidePermiso } from '@/lib/pagoProveedor';
import { PERMISO_YA_NO_SIRVE, totalPendiente } from '@/lib/porPagar';
import { nuevoUuid } from '@/lib/uuid';
import { listarCuentas } from '@/services/erp/pagoService';
import { estadoCuentaProveedor, pagarProveedor, pedirPermisoPago } from '@/services/erp/porPagarService';
import type { CuentaDinero } from '@/types/facturas';
import type { EstadoCuentaProveedor, NuevoPagoProveedor } from '@/types/porPagar';
import { useAsyncData } from './useAsyncData';

/** formulario → (permiso → esperando) → pagado */
export type FasePago = 'formulario' | 'permiso' | 'esperando' | 'pagado';

interface Carga { cuenta: EstadoCuentaProveedor | null; cuentas: CuentaDinero[] }
const VACIO: Carga = { cuenta: null, cuentas: [] };
const mensaje = (err: unknown, texto: string) => (err instanceof Error ? err.message : texto);

function useClavePago() {
  const intento = useRef<{ clave: string; huella: string } | null>(null);
  return (p: NuevoPagoProveedor): string => {
    const huella = huellaPago(p);
    if (intento.current?.huella !== huella) intento.current = { clave: nuevoUuid(), huella };
    return intento.current.clave;
  };
}

// Lo que se le debe al proveedor y de qué cuentas se puede pagar.
function useCargaPago(companyId: string, proveedorId: string) {
  return useAsyncData<Carga>(async () => {
    const [cuenta, cuentas] = await Promise.all([estadoCuentaProveedor(companyId, proveedorId), listarCuentas(companyId)]);
    return { cuenta, cuentas };
  }, VACIO, `${companyId}|${proveedorId}`);
}

// Un envío a la vez, con su error; sinFondos ofrece solicitarlos.
function useEnvioPago() {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sinFondos, setSinFondos] = useState(false);
  const limpiar = () => { setError(null); setSinFondos(false); };
  const con = async (paso: () => Promise<void>) => {
    setEnviando(true);
    limpiar();
    try { await paso(); } finally { setEnviando(false); }
  };
  const fallar = (err: unknown, texto: string) => { setSinFondos(faltanFondos(err)); setError(mensaje(err, texto)); };
  return { enviando, error, sinFondos, setError, limpiar, con, fallar };
}

export function usePagarProveedor(companyId: string, proveedorId: string) {
  const carga = useCargaPago(companyId, proveedorId);
  const claveDe = useClavePago();
  const [fase, setFase] = useState<FasePago>('formulario');
  // El permiso sirve solo para el pago (la clave) con que se pidió.
  const [autorizacion, setAutorizacion] = useState<{ clave: string; id: string } | null>(null);
  const { enviando, error, sinFondos, setError, limpiar, con, fallar } = useEnvioPago();

  // Guarda el pago; con autorización si ya se pidió.
  const pagar = (p: NuevoPagoProveedor) => con(async () => {
    const clave = claveDe(p);
    try {
      await pagarProveedor(companyId, clave, p, autorizacion?.clave === clave ? autorizacion.id : null);
      setFase('pagado');
    } catch (err) {
      if (pidePermiso(err)) { setFase('permiso'); return; }
      if (permisoPendiente(err)) { setError('Pendiente de autorización del Dueño. Intente de nuevo cuando la apruebe.'); return; }
      if (permisoCaido(err)) { setAutorizacion(null); setFase('permiso'); setError(PERMISO_YA_NO_SIRVE); return; }
      fallar(err, 'No fue posible guardar el pago.');
    }
  });

  // Pide el permiso en Pendientes; si ya no hace falta, paga directo.
  const pedirPermiso = (p: NuevoPagoProveedor, motivo: string) => con(async () => {
    const clave = claveDe(p);
    try {
      const id = await pedirPermisoPago(companyId, clave, p, motivo.trim() || null);
      if (!id) { await pagarProveedor(companyId, clave, p); setFase('pagado'); return; }
      setAutorizacion({ clave, id });
      setFase('esperando');
    } catch (err) {
      fallar(err, 'No fue posible pedir el permiso.');
    }
  });

  const volver = () => { setFase('formulario'); limpiar(); };
  const debe = totalPendiente(carga.data.cuenta?.pendientes ?? []);
  return { ...carga, debe, fase, enviando, errorPago: error, sinFondos, pagar, pedirPermiso, volver };
}
