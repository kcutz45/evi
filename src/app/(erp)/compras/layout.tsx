/**
 * app/(erp)/compras/layout.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: No abrir las pantallas con costos o montos de compra a quien
 *            no tiene permiso, aunque escriba la dirección.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): los costos se ven según el
 *            permiso. En un solo lugar para todas; las que registran algo
 *            (Comprar, Recibir…) ya revisan el suyo.
 *
 * DEPENDE DE: hooks/useAccesoErp.ts, lib/accesoErp.ts
 * USADO EN:   rutas /compras/*
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { RUTA_COMPRAS, RUTA_EN_CAMINO, RUTA_FACTURAS, RUTA_PEDIDOS, RUTA_PROVEEDORES } from '@/lib/routes';

const REVISADAS = [RUTA_COMPRAS, RUTA_FACTURAS, RUTA_PEDIDOS, RUTA_EN_CAMINO, RUTA_PROVEEDORES];

export default function ComprasLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const puede = useAccesoErp();
  const { activa } = useEmpresaActual();
  // La ficha de un proveedor usa la regla de la lista.
  const ruta = pathname.startsWith(`${RUTA_PROVEEDORES}/`) ? RUTA_PROVEEDORES : pathname;
  if (activa && REVISADAS.includes(ruta) && !puede(ruta)) {
    return <EstadoErp tipo="sin-empresa" titulo="No tiene permiso para ver esto" mensaje="Solicite al Dueño o al Gerente el permiso «Ver costos»." />;
  }
  return <>{children}</>;
}
