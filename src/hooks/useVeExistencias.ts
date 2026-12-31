/**
 * useVeExistencias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir si la persona ve existencias en la empresa activa.
 *
 * POR QUÉ EXISTE: Sin el permiso la base no las entrega: mostrar «Agotado» sería falso.
 *
 * DEPENDE DE: lib/existencias.ts, components/erp/ProveedorEmpresa.tsx
 * USADO EN:   app/(erp)/productos/*, components/erp/productos/*, precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { veExistencias } from '@/lib/existencias';

export function useVeExistencias(): boolean {
  const { activa, esDueno } = useEmpresaActual();
  return Boolean(activa) && veExistencias(esDueno, activa?.roles ?? []);
}
