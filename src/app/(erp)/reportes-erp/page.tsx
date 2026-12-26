/**
 * page.tsx (/reportes-erp)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reportes en dos pestañas: «Ventas» (un día o un mes) y
 *            «Para el contador» (IVA, libro de compras, movimientos,
 *            pagos y saldos del mes).
 *
 * POR QUÉ EXISTE: Une la empresa activa con la pestaña elegida
 *            (?vista=ventas|contador); las pantallas solo pintan. El
 *            Contador entra directo a lo suyo.
 *
 * USADO EN:   ruta /reportes-erp (RUTA_REPORTES_ERP)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { PestanasReportes, type VistaReporte } from '@/components/erp/reportes/PestanasReportes';
import { ReporteContador } from '@/components/erp/reportes/ReporteContador';
import { ReporteVentas } from '@/components/erp/reportes/ventas/ReporteVentas';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_REPORTES_ERP } from '@/lib/routes';

function vistaDe(pedida: string | null, soloContador: boolean): VistaReporte {
  if (pedida === 'ventas' || pedida === 'contador') return pedida;
  return soloContador ? 'contador' : 'ventas';
}

function Reportes() {
  const { activa, esDueno } = useEmpresaActual();
  const pedida = useSearchParams().get('vista');
  if (!activa) return null;
  // La base pide reportes.ver; sin él, decirlo en vez de «No fue posible cargar».
  if (!puedeEntrar(RUTA_REPORTES_ERP, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no ve los reportes" mensaje="Los reportes los ven el Dueño, el Gerente o el Contador." />;
  }
  const soloContador = !esDueno && activa.roles.every((r) => r === 'contador');
  const vista = vistaDe(pedida, soloContador);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold tracking-tight print:hidden">Reportes</h1>
      <PestanasReportes vista={vista} />
      {vista === 'ventas'
        ? <ReporteVentas key={activa.id} companyId={activa.id} />
        : <ReporteContador key={activa.id} companyId={activa.id} />}
    </div>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function ReportesErpPage() {
  return <Suspense><Reportes /></Suspense>;
}
