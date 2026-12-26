/**
 * page.tsx (/inventario/movimientos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Historial de movimientos de inventario de la empresa
 *            activa, con filtro por tipo y accesos para hacer uno.
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (qué movimientos puede
 *            hacer este rol) y hooks/useMovimientos.ts con la pantalla.
 *
 * USADO EN:   ruta /inventario/movimientos (RUTA_MOVIMIENTOS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { PantallaMovimientos } from '@/components/erp/inventario/historial/PantallaMovimientos';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useMovimientos } from '@/hooks/useMovimientos';
import { tiposPermitidos } from '@/lib/movimientoInventario';
import { OPCIONES_FILTRO } from '@/lib/movimientos';
import type { FiltroMovimientos } from '@/types/movimientos';

function Movimientos() {
  const { activa, esDueno } = useEmpresaActual();
  // ?tipo=inicial (desde Inventario inicial) ya trae el filtro elegido.
  const pedido = useSearchParams().get('tipo');
  const [filtro, setFiltro] = useState<FiltroMovimientos>(OPCIONES_FILTRO.find((o) => o.valor === pedido)?.valor ?? 'todos');
  const m = useMovimientos(activa?.id ?? null, filtro);
  if (!activa) return null;
  return (
    <PantallaMovimientos documentos={m.data} isLoading={m.isLoading} error={m.error} filtro={filtro}
      tipos={tiposPermitidos(esDueno, activa.roles)} onFiltro={setFiltro} onReintentar={m.recargar} />
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function MovimientosPage() {
  return <Suspense><Movimientos /></Suspense>;
}
