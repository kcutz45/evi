/**
 * page.tsx (/panel)
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio del ERP para la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa activa (marco) con los pendientes y el
 *            resumen de «Hoy» (SQL 43) y se los pasa al panel, que solo pinta.
 *
 * USADO EN:   ruta /panel (RUTA_INICIO)
 * ---------------------------------------------------------------
 */
'use client';

import { PanelInicio } from '@/components/erp/PanelInicio';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { usePanelHoy } from '@/hooks/usePanelHoy';
import { usePendientes } from '@/hooks/usePendientes';

export default function PanelPage() {
  const { activa, esDueno } = useEmpresaActual();
  const puedeDecidir = esDueno || Boolean(activa?.roles.includes('gerente'));
  const { data: pendientes } = usePendientes(puedeDecidir ? (activa?.id ?? null) : null);
  const resumen = usePanelHoy(activa?.id ?? null);
  if (!activa) return null;
  return <PanelInicio empresa={activa} esDueno={esDueno} pendientes={pendientes} resumen={resumen} />;
}
