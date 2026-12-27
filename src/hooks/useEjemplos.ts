/**
 * useEjemplos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los ejemplos del rubro de la empresa activa.
 *
 * POR QUÉ EXISTE: Los campos que muestran ejemplos están en varias
 *            pantallas; así ninguna tiene que recibir el rubro.
 *
 * DEPENDE DE: lib/ejemplosRubro.ts, components/erp/ProveedorEmpresa.tsx
 * USADO EN:   productos/PasoQueEs.tsx, PasoPresentaciones.tsx, categorias/*,
 *             variantes/HojaVariante.tsx, compras/directa/HojaProductoRapido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { ejemploProducto, ejemplosDe } from '@/lib/ejemplosRubro';
import type { TipoProducto } from '@/types/catalogo';

export function useEjemplos(tipo: TipoProducto | '' | null = null) {
  const rubro = useEmpresaActual().activa?.rubro ?? 'otro';
  return { ...ejemplosDe(rubro), producto: ejemploProducto(rubro, tipo) };
}
