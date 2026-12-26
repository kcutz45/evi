/**
 * useCerrarAfuera.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cierra un menú desplegable al tocar afuera o con Esc, y devuelve el foco a su botón.
 *
 * POR QUÉ EXISTE: Lo usan el menú «Crear» y la campana de avisos; así se comportan igual.
 *
 * DEPENDE DE: react
 * USADO EN:   components/erp/MenuCrearErp.tsx, components/erp/panel/CampanaAvisos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';

export function useCerrarAfuera(abierto: boolean, cerrar: () => void) {
  const zona = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const alClic = (e: MouseEvent) => {
      if (!zona.current?.contains(e.target as Node)) cerrar();
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      cerrar();
      zona.current?.querySelector('button')?.focus();
    };
    document.addEventListener('mousedown', alClic);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('mousedown', alClic);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto, cerrar]);
  return zona;
}
