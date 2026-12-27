/**
 * page.tsx (/panel)
 * ---------------------------------------------------------------
 * PROPÓSITO: Inicio del ERP para la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa activa (marco) con los pendientes y el
 *            resumen de «Hoy» (SQL 43 y 46) y el calendario, y se los pasa al panel, que
 *            solo pinta. Lo que cada persona ajusta en el Panel (orden y
 *            bloques ocultos) se guarda aquí, por persona y empresa.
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
import { useGuardarPreferenciaPanel, usePanelHoy } from '@/hooks/usePanelHoy';
import { usePendientes } from '@/hooks/usePendientes';
import { tiposPermitidos } from '@/lib/calendarioDia';

export default function PanelPage() {
  const { activa, esDueno } = useEmpresaActual();
  const puedeDecidir = esDueno || Boolean(activa?.roles.includes('gerente'));
  const { data: pendientes } = usePendientes(puedeDecidir ? (activa?.id ?? null) : null);
  const resumen = usePanelHoy(activa?.id ?? null);
  const calendario = useCalendarioDia(activa?.id ?? null, resumen.data ? tiposPermitidos(resumen.data.tareas, puedeDecidir) : []);
  const preferencia = useGuardarPreferenciaPanel(activa?.id ?? null);
  const guia = useGuiaInicio(puedeDecidir ? (activa?.id ?? null) : null);
  const aLaGuia = useGuiaPrimero(puedeDecidir ? (activa?.id ?? null) : null, guia);
  if (!activa) return null;
  if (aLaGuia) return <EstadoErp tipo="cargando" />;
  return (
    <>
      {/* El cambio ya se ve en pantalla; si no se pudo guardar, solo se avisa. */}
      {preferencia.error && (
        <p role="alert" className="mb-3 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">{preferencia.error}</p>
      )}
      <AvisoGuia pasos={guia.pasos} />
      <PanelInicio empresa={activa} esDueno={esDueno} pendientes={pendientes} resumen={resumen} calendario={calendario}
        onCambiarPreferencia={(p) => void preferencia.guardar(p)} />
    </>
  );
}
