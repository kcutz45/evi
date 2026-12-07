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
import { useVender } from '@/hooks/useVender';
import type { EmpresaTicket } from '@/lib/ticketImpresion';

function Vender({ companyId, empresa }: { companyId: string; empresa: EmpresaTicket }) {
  const v = useVender(companyId);
  return (
    <>
      <PantallaVender v={v} empresa={empresa} />
      <AvisoErp texto={v.aviso} onCerrar={v.cerrarAviso} />
    </>
  );
}

export default function VenderPage() {
  const { activa } = useEmpresaActual();
  if (!activa) return null;
  return <Vender key={activa.id} companyId={activa.id} empresa={{ nombre: activa.nombre, nit: activa.nit }} />;
}
