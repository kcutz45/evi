/**
 * page.tsx (/sueldos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Los empleados del negocio elegido, sus días y sus pagos.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): sueldos con pago por día.
 *
 * DEPENDE DE: components/erp/sueldos/PantallaSueldos.tsx
 * USADO EN:   ruta /sueldos (RUTA_SUELDOS)
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { PantallaSueldos } from '@/components/erp/sueldos/PantallaSueldos';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_SUELDOS } from '@/lib/routes';

export default function SueldosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_SUELDOS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no ve los sueldos" mensaje="Los maneja el Dueño." />;
  }
  return <PantallaSueldos key={activa.id} companyId={activa.id} negocio={activa.nombre} esDueno={esDueno || activa.roles.includes('dueno')} />;
}
