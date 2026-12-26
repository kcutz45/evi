/**
 * useZonaElemento.ts
 *
 * PROPÓSITO:  Dónde está en la pantalla el primer elemento visible de una lista
 *             de selectores, y lo sigue si se mueve (scroll, menú que se abre).
 * POR QUÉ EXISTE: El recorrido señala controles que otra pantalla pinta y que
 *             aparecen cuando terminan de cargar sus datos.
 * DEPENDE DE: lib/constants.ts
 * USADO EN:   components/erp/recorrido/Senal.tsx
 */
'use client';

import { useEffect, useState } from 'react';
import { MS_SEGUIR_ELEMENTO } from '@/lib/constants';

export interface Zona {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

function buscarVisible(selectores: string[]): Element | null {
  for (const s of selectores) {
    const visible = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length > 0);
    if (visible) return visible;
  }
  return null;
}

function medir(e: Element): Zona {
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, ancho: r.width, alto: r.height };
}

const iguales = (a: Zona | null, b: Zona | null) => a === b
  || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.ancho === b.ancho && a.alto === b.alto);

export function useZonaElemento(selectores: string[]): Zona | null {
  const [zona, setZona] = useState<Zona | null>(null);
  const clave = selectores.join('|');
  useEffect(() => {
    const lista = clave.split('|').filter(Boolean);
    let mostrado: Element | null = null;
    const revisar = () => {
      const e = buscarVisible(lista);
      // Solo al encontrarlo: después la persona se puede desplazar libremente.
      if (e && e !== mostrado) e.scrollIntoView({ block: 'nearest' });
      mostrado = e;
      const nueva = e ? medir(e) : null;
      setZona((z) => (iguales(z, nueva) ? z : nueva));
    };
    revisar();
    const reloj = window.setInterval(revisar, MS_SEGUIR_ELEMENTO);
    return () => window.clearInterval(reloj);
  }, [clave]);
  return zona;
}
