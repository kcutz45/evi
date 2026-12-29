/**
 * page.tsx (Pagos realizados)
 * ---------------------------------------------------------------
 * PROPÓSITO: Ruta /compras/pagos: junta la empresa activa, el permiso y los datos.
 *
 * POR QUÉ EXISTE: Los pagos de toda la empresa solo los ve quien supervisa la caja; a otro le saldrían incompletos.
 *
 * DEPENDE DE: hooks/usePagosHechos.ts, PantallaPagosHechos
 * USADO EN:   ruta /compras/pagos (RUTA_PAGOS_HECHOS)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaPagosHechos } from '@/components/erp/compras/pagos/PantallaPagosHechos';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { usePagosHechos } from '@/hooks/usePagosHechos';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_PAGOS_HECHOS } from '@/lib/routes';

function Contenido({ companyId }: { companyId: string }) {
  return <PantallaPagosHechos d={usePagosHechos(companyId)} />;
}

export default function PagosHechosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_PAGOS_HECHOS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="No tiene permiso para ver esto" mensaje="Los pagos los ven el Dueño, el Gerente y el Contador." />;
  }
  return <Contenido key={activa.id} companyId={activa.id} />;
}
