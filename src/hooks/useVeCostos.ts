/**
 * useVeCostos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Decir si la persona ve costos en la empresa activa.
 *
 * POR QUÉ EXISTE: Lo preguntan tarjetas y filas muy adentro: así no pasa de mano en mano.
 *
 * DEPENDE DE: lib/costos.ts, components/erp/ProveedorEmpresa.tsx
 * USADO EN:   components/erp/inventario/*, kardex/*, compras/enRuta/*
 * ---------------------------------------------------------------
 */
'use client';

import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { veCostos } from '@/lib/costos';

export function useVeCostos(): boolean {
  const { activa, esDueno } = useEmpresaActual();
  return Boolean(activa) && veCostos(esDueno, activa?.roles ?? []);
}
