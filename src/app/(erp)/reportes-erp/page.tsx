/**
 * page.tsx (/reportes-erp)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reportes en dos pestañas: «Ventas» (un día o un mes) y
 *            «Para el contador» (IVA, libro de compras, movimientos,
 *            pagos y saldos del mes).
 *
 * POR QUÉ EXISTE: Une la empresa activa con la pestaña elegida
 *            (?vista=negocio|contador); las pantallas solo pintan. El
 *            Contador entra directo a lo suyo.
 *
 * USADO EN:   ruta /reportes-erp (RUTA_REPORTES_ERP)
 * ---------------------------------------------------------------
 */
'use client';

import { redirect, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { ReporteNegocio } from '@/components/erp/reportes/negocio/ReporteNegocio';
import { BuscadorReportes } from '@/components/erp/reportes/BuscadorReportes';
import { PestanasReportes, type VistaReporte } from '@/components/erp/reportes/PestanasReportes';
import { ReporteContador } from '@/components/erp/reportes/ReporteContador';
import { esPermiso } from '@/lib/permisosEquipo';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_REPORTE_VENTAS, RUTA_REPORTES_ERP } from '@/lib/routes';

function vistaDe(pedida: string | null, soloContador: boolean): VistaReporte {
  if (pedida === 'negocio' || pedida === 'contador') return pedida;
  return soloContador ? 'contador' : 'negocio';
}

function Reportes() {
  const { activa, esDueno } = useEmpresaActual();
  const pedida = useSearchParams().get('vista');
  // Enlaces guardados de antes: ese reporte ahora es el módulo Ventas.
  if (pedida === 'ventas') redirect(RUTA_REPORTE_VENTAS);
  if (!activa) return null;
  // La base pide reportes.ver; sin él, decirlo en vez de «No fue posible cargar».
  if (!puedeEntrar(RUTA_REPORTES_ERP, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="No tiene permiso para ver los reportes" mensaje="Solicite al Dueño o al Gerente el permiso «Ver reportes»." />;
  }
  const soloContador = !esDueno && activa.roles.every((r) => r === 'contador' || esPermiso(r));
  const vista = vistaDe(pedida, soloContador);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight print:hidden">Reportes</h1>
      <BuscadorReportes />
      <PestanasReportes vista={vista} />
      {vista === 'negocio' && <ReporteNegocio key={activa.id} companyId={activa.id} />}
      {vista === 'contador' && <ReporteContador key={activa.id} companyId={activa.id} />}
    </div>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function ReportesErpPage() {
  return <Suspense><Reportes /></Suspense>;
}
