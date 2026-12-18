/**
 * useAccesoErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Devuelve `puede(href)` con el rol de la empresa activa.
 *
 * POR QUÉ EXISTE: La barra, «Más», el «+» y el buscador no reciben el
 *            rol por props; así lo leen todos del mismo lugar.
 *
 * DEPENDE DE: lib/accesoErp.ts, components/erp/ProveedorEmpresa.tsx
 * USADO EN:   components/erp/BarraErp.tsx, HojaMasErp.tsx, NavInferiorErp.tsx,
 *             MenuCrearErp.tsx, BuscadorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback } from 'react';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { puedeEntrar, tieneRegla } from '@/lib/accesoErp';

export function useAccesoErp(): (href: string) => boolean {
  const { activa, esDueno } = useEmpresaActual();
  const roles = activa?.roles;
  // Sin empresa todavía no se sabe el rol: solo lo que todos pueden ver (sin flash de «Miembros»).
  return useCallback((href: string) => (roles ? puedeEntrar(href, esDueno, roles) : !tieneRegla(href)), [roles, esDueno]);
}
