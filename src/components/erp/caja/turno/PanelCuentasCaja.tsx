/**
 * PanelCuentasCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Integra «Cuentas y bancos» dentro de la pestaña del módulo
 *            /caja, cargando los datos solo cuando un rol autorizado
 *            abre esa pestaña.
 *
 * POR QUÉ EXISTE: Agrupa toda la operación financiera de caja y bancos
 *            en un mismo módulo sin cargar saldos bancarios para roles
 *            que no tienen permiso de visualización.
 *
 * DEPENDE DE: hooks/useCuentasDinero.ts, ListaCuentas.tsx, AvisoErp.tsx
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { useCuentasDinero } from '@/hooks/useCuentasDinero';
import type { CuentaConSaldo, DatosCuenta } from '@/types/facturas';
import { ListaCuentas } from '../ListaCuentas';

export function PanelCuentasCaja({ companyId }: { companyId: string }) {
  const cuentas = useCuentasDinero(companyId);
  const [aviso, setAviso] = useState<string | null>(null);

  const crear = async (d: DatosCuenta) => {
    const ok = await cuentas.crear(d);
    if (ok) setAviso('Cuenta bancaria registrada correctamente.');
    return ok;
  };
  const archivar = (c: CuentaConSaldo) => {
    void cuentas.archivar(c).then((ok) => ok && setAviso(c.archivada ? 'Cuenta reactivada.' : 'Cuenta archivada.'));
  };

  return (
    <>
      <ListaCuentas embebida cuentas={cuentas.data.cuentas} movimientos={cuentas.data.movimientos}
        isLoading={cuentas.isLoading} error={cuentas.error} puedeEditar enviando={cuentas.enviando} onCrear={crear}
        moviendo={cuentas.moviendo} errorMovimiento={cuentas.errorMovimiento} onMover={cuentas.mover} onArchivar={archivar} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
      <AvisoErp texto={cuentas.errorEnvio} onCerrar={cuentas.cerrarError} />
    </>
  );
}
