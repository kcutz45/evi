/**
 * useBajando.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Dice si la persona va bajando por la pantalla.
 *
 * POR QUÉ EXISTE: La barra flotante se aparta al leer hacia abajo y vuelve
 *            al subir, al llegar al final o al detenerse. Antes solo volvía
 *            al subir: si ya no había qué deslizar, se perdía (28-dic-2026).
 *
 * DEPENDE DE: —
 * USADO EN:   components/erp/NavInferiorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';

const MINIMO_PX = 12;
const DETENIDO_MS = 500;

export function useBajando(clave: string): boolean {
  const [bajando, setBajando] = useState(false);
  useEffect(() => {
    setBajando(false);
    const principal = document.querySelector('main');
    if (!principal) return undefined;
    let antes = principal.scrollTop;
    let espera = 0;
    const alMover = () => {
      const ahora = principal.scrollTop;
      window.clearTimeout(espera);
      espera = window.setTimeout(() => setBajando(false), DETENIDO_MS);
      // El final se revisa siempre: se puede llegar de a poquitos.
      if (ahora + principal.clientHeight >= principal.scrollHeight - MINIMO_PX) setBajando(false);
      else if (Math.abs(ahora - antes) < MINIMO_PX) return;
      else setBajando(ahora > antes);
      antes = ahora;
    };
    principal.addEventListener('scroll', alMover, { passive: true });
    return () => {
      window.clearTimeout(espera);
      principal.removeEventListener('scroll', alMover);
    };
  }, [clave]);
  return bajando;
}
