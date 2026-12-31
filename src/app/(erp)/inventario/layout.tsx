/**
 * app/(erp)/inventario/layout.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: No abrir Existencias ni Movimientos a quien no tiene permiso,
 *            aunque escriba la dirección.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): ver el inventario se puede
 *            quitar por persona. Las pantallas que registran algo ya revisan
 *            su propio permiso.
 *
 * DEPENDE DE: hooks/useAccesoErp.ts, lib/accesoErp.ts
 * USADO EN:   rutas /inventario/*
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { RUTA_INVENTARIO, RUTA_MOVIMIENTOS } from '@/lib/routes';

const REVISADAS = [RUTA_INVENTARIO, RUTA_MOVIMIENTOS];

export default function InventarioLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const puede = useAccesoErp();
  const { activa } = useEmpresaActual();
  if (activa && REVISADAS.includes(pathname) && !puede(pathname)) {
    return <EstadoErp tipo="sin-empresa" titulo="No tiene permiso para ver esto" mensaje="Solicite al Dueño o al Gerente el permiso «Ver inventario»." />;
  }
  return <>{children}</>;
}
