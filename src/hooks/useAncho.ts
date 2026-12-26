/**
 * useAncho.ts
 *
 * PROPÓSITO:  Ancho en píxeles de un elemento, actualizado cuando cambia.
 * POR QUÉ EXISTE: Una gráfica SVG estirada deforma textos y esquinas; con el
 *             ancho real se dibuja a su tamaño exacto en cualquier pantalla.
 * DEPENDE DE: ResizeObserver
 * USADO EN:   components/erp/graficas/GraficaDias.tsx
 */
'use client';

import { useEffect, useRef, useState } from 'react';

export function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const observador = new ResizeObserver(([e]) => { if (e) setAncho(Math.floor(e.contentRect.width)); });
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, []);
  return { ref, ancho };
}
