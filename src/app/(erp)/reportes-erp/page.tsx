/**
 * page.tsx (/reportes-erp)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reporte para el contador: lo del mes (IVA, libro de
 *            compras, movimientos, pagos y saldos), listo para mandar.
 *
 * POR QUÉ EXISTE: Une la empresa activa con la pantalla, que solo pinta.
 *
 * USADO EN:   ruta /reportes-erp (RUTA_REPORTES_ERP)
 * ---------------------------------------------------------------
 */
'use client';

import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { ReporteContador } from '@/components/erp/reportes/ReporteContador';

export default function ReportesErpPage() {
  const { activa } = useEmpresaActual();
  if (!activa) return null;
  return <ReporteContador key={activa.id} companyId={activa.id} />;
}
