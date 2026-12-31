/**
 * page.tsx (/gastos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Los gastos del negocio elegido. Con ?pagar=<id> abre el pago
 *            de ese gasto fijo.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): gastos por cada negocio.
 *
 * DEPENDE DE: components/erp/gastos/PantallaGastos.tsx
 * USADO EN:   ruta /gastos (RUTA_GASTOS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { PantallaGastos } from '@/components/erp/gastos/PantallaGastos';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { puedeEntrar } from '@/lib/accesoErp';
import { RUTA_GASTOS } from '@/lib/routes';

function ConParametros() {
  const { activa, esDueno } = useEmpresaActual();
  const pagar = useSearchParams().get('pagar');
  if (!activa) return null;
  if (!puedeEntrar(RUTA_GASTOS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no ve los gastos" mensaje="Los registran el Dueño, el Gerente y el Cajero." />;
  }
  return <PantallaGastos key={`${activa.id}|${pagar ?? ''}`} companyId={activa.id} esDueno={esDueno || activa.roles.includes('dueno')} pagar={pagar} />;
}

export default function GastosPage() {
  return <Suspense fallback={<EstadoErp tipo="cargando" />}><ConParametros /></Suspense>;
}
