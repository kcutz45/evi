/**
 * useBajando.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Dice si la persona va bajando por la pantalla.
 *
 * POR QUÉ EXISTE: La barra flotante se aparta al leer hacia abajo y vuelve
 *            al subir, para no tapar el contenido.
 *
 * DEPENDE DE: —
 * USADO EN:   components/erp/NavInferiorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';

const MINIMO_PX = 12;

export function useBajando(clave: string): boolean {
  const [bajando, setBajando] = useState(false);
  useEffect(() => {
    setBajando(false);
    const principal = document.querySelector('main');
    if (!principal) return undefined;
    let antes = principal.scrollTop;
    const alMover = () => {
      const ahora = principal.scrollTop;
      if (Math.abs(ahora - antes) < MINIMO_PX) return;
      const alFinal = ahora + principal.clientHeight >= principal.scrollHeight - MINIMO_PX;
      setBajando(ahora > antes && !alFinal);
      antes = ahora;
    };
    principal.addEventListener('scroll', alMover, { passive: true });
    return () => principal.removeEventListener('scroll', alMover);
  }, [clave]);
  return bajando;
}
