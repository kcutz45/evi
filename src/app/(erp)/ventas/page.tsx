/**
 * page.tsx — /ventas
 * ---------------------------------------------------------------
 * PROPÓSITO: Registro de ventas del día y, en otra pestaña, el reporte por día o mes.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026): el menú Ventas debe mostrar las ventas; los precios y combos pasaron a Productos.
 *            Desde el 27-dic-2026 abre en el registro: cada venta y el total del día.
 *
 * DEPENDE DE: components/erp/ventas/*, components/erp/reportes/ventas/ReporteVentas.tsx, lib/accesoErp.ts
 * USADO EN:   ruta /ventas (RUTA_VENTAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { ReporteVentas } from '@/components/erp/reportes/ventas/ReporteVentas';
import { PestanasVentas } from '@/components/erp/ventas/PestanasVentas';
import { RegistroVentas } from '@/components/erp/ventas/RegistroVentas';
import { useNombresEquipo } from '@/hooks/useNombresEquipo';
import { useRegistroVentas } from '@/hooks/useRegistroVentas';
import { puedeEntrar } from '@/lib/accesoErp';
import { periodoDeRuta } from '@/lib/buscadorReportes';
import { hoyGT } from '@/lib/dates';
import { RUTA_VENTAS } from '@/lib/routes';
import type { EmpresaTicket } from '@/lib/ticketImpresion';

function Registro({ companyId, empresa, esDueno }: { companyId: string; empresa: EmpresaTicket; esDueno: boolean }) {
  const registro = useRegistroVentas(companyId);
  const vendedores = useNombresEquipo(companyId, esDueno);
  return <RegistroVentas companyId={companyId} empresa={empresa} r={registro} vendedores={vendedores} />;
}

function Ventas() {
  const p = useSearchParams();
  const inicial = periodoDeRuta(p.get('modo'), p.get('inicio'), hoyGT());
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_VENTAS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no ve las ventas" mensaje="Las ventas las ven el Dueño, el Gerente o el Contador." />;
  }
  // Un enlace con período («ventas de noviembre») siempre es del reporte.
  const vista = inicial || p.get('vista') === 'reporte' ? 'reporte' : 'registro';
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight print:hidden">Ventas</h1>
      <PestanasVentas vista={vista} />
      {vista === 'registro' && <Registro key={activa.id} companyId={activa.id} empresa={{ nombre: activa.nombre, nit: activa.nit }} esDueno={esDueno} />}
      {vista === 'reporte' && <ReporteVentas key={`${activa.id}|${inicial?.modo ?? ''}|${inicial?.inicio ?? ''}`} companyId={activa.id} inicial={inicial} />}
    </div>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function VentasPage() {
  return <Suspense><Ventas /></Suspense>;
}
