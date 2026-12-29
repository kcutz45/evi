/**
 * page.tsx (/productos/combos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Los combos de la empresa activa: crearlos, activarlos,
 *            pausarlos y sumarles regalos.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso (Dueño y Gerente arman
 *            combos; activarlos y sumar regalos es solo del Dueño, lo
 *            exige la base) y hooks/useCombos.ts con la pantalla.
 *
 * USADO EN:   ruta /productos/combos (RUTA_COMBOS)
 * ---------------------------------------------------------------
 */
'use client';

import { AvisoErp } from '@/components/erp/AvisoErp';
import { PantallaCombos } from '@/components/erp/combos/PantallaCombos';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCombos } from '@/hooks/useCombos';

function Combos({ companyId }: { companyId: string }) {
  const c = useCombos(companyId);
  if (c.combos.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los combos" mensaje={c.combos.error} onReintentar={c.combos.recargar} />;
  return (
    <>
      <PantallaCombos c={c} />
      <AvisoErp texto={c.aviso} onCerrar={c.cerrarAviso} />
    </>
  );
}

export default function CombosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => r === 'gerente' || r === 'permiso:promociones.editar')) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no arma combos" mensaje="Los combos los maneja el Gerente o el Dueño." />;
  }
  return <Combos key={activa.id} companyId={activa.id} />;
}
