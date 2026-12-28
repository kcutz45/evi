/**
 * page.tsx (/vender)
 * ---------------------------------------------------------------
 * PROPÓSITO: El punto de venta de la empresa activa: leer o buscar
 *            productos, armar el ticket y cobrar en efectivo con vuelto.
 *
 * POR QUÉ EXISTE: Une la empresa y hooks/useVender.ts con la pantalla,
 *            que solo pinta (docs/ERP_VENTAS.md, parte C). Tarjeta,
 *            transferencia y cliente con NIT llegan en la parte D.
 *
 * USADO EN:   ruta /vender (RUTA_VENDER)
 * ---------------------------------------------------------------
 */
'use client';

import { AvisoErp } from '@/components/erp/AvisoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { PantallaVender } from '@/components/erp/vender/PantallaVender';
import { useAuth } from '@/hooks/useAuth';
import { usePuedeRecaudarDespues } from '@/hooks/usePuedeRecaudarDespues';
import { useVender } from '@/hooks/useVender';
import { EDITAN_PRECIOS } from '@/lib/constants';
import type { EmpresaTicket } from '@/lib/ticketImpresion';

interface VenderProps { companyId: string; empresa: EmpresaTicket; esDueno: boolean; roles: string[] }

function Vender({ companyId, empresa, esDueno, roles }: VenderProps) {
  const v = useVender(companyId);
  const puedeDespues = usePuedeRecaudarDespues(companyId, esDueno, roles);
  return (
    <>
      <PantallaVender v={v} empresa={empresa} puedeDespues={puedeDespues}
        puedePrecios={esDueno || roles.some((r) => EDITAN_PRECIOS.includes(r))} />
      <AvisoErp texto={v.aviso} onCerrar={v.cerrarAviso} />
    </>
  );
}

export default function VenderPage() {
  const { activa, esDueno } = useEmpresaActual();
  const { perfil } = useAuth();
  if (!activa) return null;
  return <Vender key={activa.id} companyId={activa.id} empresa={{ nombre: activa.nombre, nit: activa.nit, atiende: perfil?.fullName || undefined }}
    esDueno={esDueno} roles={activa.roles} />;
}
