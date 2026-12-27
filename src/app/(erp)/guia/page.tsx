/**
 * page.tsx (/guia)
 * ---------------------------------------------------------------
 * PROPÓSITO: Guía de inicio rápido de la empresa activa.
 *
 * POR QUÉ EXISTE: Une el avance (hooks/useGuiaInicio.ts) y el menú según
 *            el rol con PantallaGuia. Aquí llega quien acaba de
 *            registrar su empresa.
 *
 * USADO EN:   ruta /guia (RUTA_GUIA)
 * ---------------------------------------------------------------
 */
'use client';

import { gruposVisibles } from '@/components/erp/gruposNavErp';
import { AvisoFormato } from '@/components/erp/formato/AvisoFormato';
import { PantallaGuia } from '@/components/erp/guia/PantallaGuia';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useFormatoDatos } from '@/hooks/useFormatoDatos';
import { useGuiaInicio } from '@/hooks/useGuiaInicio';
import { useGuiaVista } from '@/hooks/useGuiaPrimero';

export default function GuiaPage() {
  const { activa, esDueno } = useEmpresaActual();
  // Los pasos de arranque son de quien configura la empresa; el recorrido y el mapa, de todos.
  const configura = esDueno || Boolean(activa?.roles.includes('gerente'));
  const companyId = configura ? (activa?.id ?? null) : null;
  const guia = useGuiaInicio(companyId);
  const { formato } = useFormatoDatos(companyId);
  useGuiaVista(companyId);
  // Antes del primer producto, el formato de los nombres solo distrae.
  const conProducto = guia.pasos?.find((p) => p.id === 'productos')?.hecho === true;
  const modulos = gruposVisibles(useAccesoErp());
  return (
    <>
      {conProducto && <AvisoFormato formato={formato} />}
      <PantallaGuia pasos={guia.pasos} isLoading={guia.isLoading} error={guia.error} modulos={modulos} onReintentar={guia.recargar} />
    </>
  );
}
