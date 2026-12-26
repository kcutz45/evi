/**
 * usePlaceholderVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Texto de ayuda del buscador de Vender: «Escaneá o buscá
 *            · F2» en pantallas anchas y sin « · F2» en celular.
 *
 * POR QUÉ EXISTE: A 320 px el texto completo se cortaba («Escaneá o
 *            busc…») y en un celular no hay tecla F2 (punto 58 de la
 *            décima ronda). El placeholder no se puede cambiar con CSS.
 *
 * DEPENDE DE: lib/constants.ts
 * USADO EN:   components/erp/vender/BuscadorVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { ANCHO_MIN_PLACEHOLDER_CON_TECLA } from '@/lib/constants';

export function usePlaceholderVenta(): string {
  const [angosta, setAngosta] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${ANCHO_MIN_PLACEHOLDER_CON_TECLA - 1}px)`);
    const actualizar = () => setAngosta(mq.matches);
    actualizar();
    mq.addEventListener('change', actualizar);
    return () => mq.removeEventListener('change', actualizar);
  }, []);
  return angosta ? 'Escanee o busque' : 'Escanee o busque · F2';
}
