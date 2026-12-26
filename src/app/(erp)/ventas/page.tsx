/**
 * page.tsx — /ventas
 * ---------------------------------------------------------------
 * PROPÓSITO: Reporte de ventas por día o mes.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026): el menú Ventas debe mostrar las ventas; los precios y combos pasaron a Productos.
 *
 * DEPENDE DE: components/erp/reportes/ventas/ReporteVentas.tsx, lib/accesoErp.ts
 * USADO EN:   ruta /ventas (RUTA_VENTAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { ReporteVentas } from '@/components/erp/reportes/ventas/ReporteVentas';
import { puedeEntrar } from '@/lib/accesoErp';
import { periodoDeRuta } from '@/lib/buscadorReportes';
import { hoyGT } from '@/lib/dates';
import { RUTA_VENTAS } from '@/lib/routes';

function Ventas() {
  const p = useSearchParams();
  const inicial = periodoDeRuta(p.get('modo'), p.get('inicio'), hoyGT());
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_VENTAS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no ve las ventas" mensaje="El reporte de ventas lo ven el Dueño, el Gerente o el Contador." />;
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight print:hidden">Ventas</h1>
      <ReporteVentas key={`${activa.id}|${inicial?.modo ?? ''}|${inicial?.inicio ?? ''}`} companyId={activa.id} inicial={inicial} />
    </div>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function VentasPage() {
  return <Suspense><Ventas /></Suspense>;
}
