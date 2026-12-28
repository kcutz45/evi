/**
 * PantallaCuentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Une las cuentas de la empresa con su lista: solo efectivo
 *            (Caja) o solo bancos (Bancos), con sus avisos.
 *
 * POR QUÉ EXISTE: El dueño pidió Caja y Bancos totalmente separados
 *            (28-dic-2026). Comparten el trabajo; nunca se mezclan en pantalla.
 *
 * DEPENDE DE: hooks/useCuentasDinero.ts, ./ListaCuentas.tsx
 * USADO EN:   app/(erp)/caja/cuentas/page.tsx, app/(erp)/bancos/page.tsx, ./turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { useCuentasDinero } from '@/hooks/useCuentasDinero';
import type { ClaseCuenta } from '@/lib/cuentasDinero';
import type { CuentaConSaldo, DatosCuenta } from '@/types/facturas';
import { ListaCuentas } from './ListaCuentas';

export function PantallaCuentas({ companyId, clase, embebida }: { companyId: string; clase: ClaseCuenta; embebida?: boolean }) {
  const cuentas = useCuentasDinero(companyId);
  const [aviso, setAviso] = useState<string | null>(null);
  const crear = async (d: DatosCuenta) => {
    const ok = await cuentas.crear(d);
    if (ok) setAviso('Cuenta agregada. Ya puede pagar desde ella.');
    return ok;
  };
  const archivar = (c: CuentaConSaldo) => {
    void cuentas.archivar(c).then((ok) => ok && setAviso(c.archivada ? 'Cuenta recuperada.' : 'Cuenta archivada: ya no aparece para pagar.'));
  };
  return (
    <>
      <ListaCuentas clase={clase} embebida={embebida} todas={cuentas.data.cuentas} movimientos={cuentas.data.movimientos} isLoading={cuentas.isLoading} error={cuentas.error}
        enviando={cuentas.enviando} onCrear={crear}
        moviendo={cuentas.moviendo} errorMovimiento={cuentas.errorMovimiento} onMover={cuentas.mover} onArchivar={archivar} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
      <AvisoErp texto={cuentas.errorEnvio} onCerrar={cuentas.cerrarError} />
    </>
  );
}
