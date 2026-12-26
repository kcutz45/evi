/**
 * useLineasHeredadas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pasar lo ya armado (proveedor y productos) entre «Ya lo
 *            tengo» y «Va en camino» sin perder nada.
 *
 * POR QUÉ EXISTE: Al cambiar de modo se monta otro formulario; en la
 *            ronda 19 los productos anotados se borraban sin aviso.
 *
 * DEPENDE DE: hooks/useRecepcion.ts (LineasRecepcion)
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import type { LineaRecepcion } from '@/types/compras';
import type { LineasRecepcion } from './useRecepcion';

export interface CompraArmada {
  proveedorId: string;
  lineas: LineaRecepcion[];
}

/** Las carga una sola vez, cuando ya hay catálogo. */
export function useLineasHeredadas(armada: CompraArmada | null, hayProductos: boolean, l: LineasRecepcion) {
  const puestas = useRef(false);
  useEffect(() => {
    if (!armada || !hayProductos || puestas.current) return;
    puestas.current = true;
    if (armada.lineas.length > 0) l.cargar(armada.lineas);
  }, [armada, hayProductos, l]);
}
