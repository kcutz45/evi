/**
 * page.tsx (/bancos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Las cuentas de banco de la empresa, con su saldo y movimientos.
 *
 * POR QUÉ EXISTE: El dueño pidió Caja y Bancos totalmente separados
 *            (28-dic-2026). Solo entra quien maneja las cuentas.
 *
 * DEPENDE DE: components/erp/caja/PantallaCuentas.tsx
 * USADO EN:   ruta /bancos (RUTA_BANCOS)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaCuentas } from '@/components/erp/caja/PantallaCuentas';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { editaCuentas } from '@/lib/cuentasDinero';

export default function BancosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!editaCuentas(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no ve las cuentas de banco" mensaje="Lo maneja el Dueño o el Gerente." />;
  }
  return <PantallaCuentas key={activa.id} companyId={activa.id} clase="bancos" />;
}
