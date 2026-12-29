/**
 * page.tsx (/panel)
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio del ERP para la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa activa (marco) con el
 *            resumen de «Hoy» (SQL 43 y 46) y el calendario, y se los pasa al panel, que
 *            solo pinta. El diseño de cada persona vive en hooks/useDisenoPanel.ts.
 *
 * USADO EN:   ruta /panel (RUTA_INICIO)
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from '@/components/erp/EstadoErp';
import { AvisoGuia } from '@/components/erp/guia/AvisoGuia';
import { PanelInicio } from '@/components/erp/PanelInicio';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCalendarioDia } from '@/hooks/useCalendarioDia';
import { useGuiaInicio } from '@/hooks/useGuiaInicio';
import { useGuiaPrimero } from '@/hooks/useGuiaPrimero';
import { usePanelHoy } from '@/hooks/usePanelHoy';
import { tiposPermitidos } from '@/lib/calendarioDia';

export default function PanelPage() {
  const { activa, esDueno } = useEmpresaActual();
  const puedeDecidir = esDueno || Boolean(activa?.roles.some((r) => r === 'gerente' || r === 'permiso:autorizacion.decidir'));
  const resumen = usePanelHoy(activa?.id ?? null);
  const calendario = useCalendarioDia(activa?.id ?? null, resumen.data ? tiposPermitidos(resumen.data.tareas, puedeDecidir) : []);
  const guia = useGuiaInicio(puedeDecidir ? (activa?.id ?? null) : null);
  const aLaGuia = useGuiaPrimero(puedeDecidir ? (activa?.id ?? null) : null, guia);
  if (!activa) return null;
  if (aLaGuia) return <EstadoErp tipo="cargando" />;
  return (
    <>
      <AvisoGuia pasos={guia.pasos} />
      <PanelInicio empresa={activa} esDueno={esDueno} resumen={resumen} calendario={calendario} />
    </>
  );
}
