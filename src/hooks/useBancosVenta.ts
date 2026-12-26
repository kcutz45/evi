/**
 * useBancosVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga las cuentas de banco activas de la empresa para
 *            cobros con tarjeta, transferencia y pago mixto en /vender.
 *
 * POR QUÉ EXISTE: Decisión 4 (docs/ERP_VENTAS.md): tarjeta y
 *            transferencia siempre eligen una cuenta de banco de
 *            /caja/cuentas y nunca caen al cajón.
 *
 * DEPENDE DE: services/erp/pagoService.ts, types/facturas.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { listarCuentas } from '@/services/erp/pagoService';
import type { CuentaDinero } from '@/types/facturas';

export function useBancosVenta(companyId: string) {
  const [bancos, setBancos] = useState<CuentaDinero[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const todas = await listarCuentas(companyId);
      setBancos(todas.filter((c) => c.tipo === 'banco'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No fue posible cargar las cuentas de banco.');
    } finally {
      setCargando(false);
    }
  }, [companyId]);

  useEffect(() => { void recargar(); }, [recargar]);

  return { bancos, cargando, error, recargar };
}
