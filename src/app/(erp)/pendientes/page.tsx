/**
 * page.tsx (/pendientes)
 * ---------------------------------------------------------------
 * PROPÓSITO: Pendientes del ERP: autorizaciones por decidir (fiar más
 *            del límite y lo demás que pasa del límite de un rol).
 *
 * POR QUÉ EXISTE: Une la empresa activa y hooks/useAutorizaciones.ts
 *            con PantallaPendientes. La base decide quién ve y quién
 *            aprueba (38_fiado_clientes.sql, 11 decide_approval).
 *
 * USADO EN:   ruta /pendientes (RUTA_PENDIENTES)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaPendientes } from '@/components/erp/pendientes/PantallaPendientes';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAutorizaciones } from '@/hooks/useAutorizaciones';

function Pendientes({ companyId, esDueno }: { companyId: string; esDueno: boolean }) {
  const a = useAutorizaciones(companyId, esDueno);
  return (
    <PantallaPendientes datos={a.data} isLoading={a.isLoading} error={a.error} decidiendo={a.decidiendo}
      onRecargar={a.recargar} onDecidir={a.decidir}
      fondos={{ esDueno, cuentas: a.cuentas, errorCuentas: a.errorCuentas, onEntregar: a.entregar }} />
  );
}

export default function PendientesPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  return <Pendientes key={activa.id} companyId={activa.id} esDueno={esDueno} />;
}
