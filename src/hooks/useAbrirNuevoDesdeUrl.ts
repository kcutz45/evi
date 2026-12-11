/**
 * useAbrirNuevoDesdeUrl.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Si la dirección trae ?nuevo=1, abre el formulario de
 *            «nuevo» de la pantalla y quita el parámetro de la dirección.
 *
 * POR QUÉ EXISTE: El «+» y el buscador global llevan a /clientes?nuevo=1
 *            o /compras/proveedores?nuevo=1. Quitar el parámetro hace que
 *            volver a elegirlo estando ya en la pantalla la abra otra vez,
 *            y que recargar la página no la reabra.
 *
 * USADO EN:   app/(erp)/clientes/page.tsx, app/(erp)/compras/proveedores/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export function useAbrirNuevoDesdeUrl(abrir: () => void) {
  const pide = useSearchParams().get('nuevo') !== null;
  const router = useRouter();
  const pathname = usePathname();
  // En un ref: el efecto depende solo de si la dirección lo pide.
  const accion = useRef(abrir);
  accion.current = abrir;
  useEffect(() => {
    if (!pide) return;
    accion.current();
    router.replace(pathname, { scroll: false });
  }, [pide, pathname, router]);
}
