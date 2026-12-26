/**
 * useIrAlAncla.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuando los datos ya están en pantalla, baja hasta la sección que pide la dirección (#productos).
 *
 * POR QUÉ EXISTE: El navegador busca la sección al abrir la página, pero los reportes se pintan después de cargar.
 *
 * DEPENDE DE: react
 * USADO EN:   reportes/negocio/ReporteNegocio.tsx, reportes/ReporteContador.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';

export function useIrAlAncla(listo: boolean) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (listo && id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [listo]);
}
