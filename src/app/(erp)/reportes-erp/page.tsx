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

import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { ReporteContador } from '@/components/erp/reportes/ReporteContador';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_REPORTES_ERP } from '@/lib/routes';

export default function ReportesErpPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  // La base pide reportes.ver; sin él, decirlo en vez de «No pudimos cargar».
  if (!puedeEntrar(RUTA_REPORTES_ERP, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no ve los reportes" mensaje="Los reportes los ven el Dueño, el Gerente o el Contador." />;
  }
  return <ReporteContador key={activa.id} companyId={activa.id} />;
}
