/**
 * useEleccionConFlechas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir un resultado de una lista con ↑ ↓ desde la caja de
 *            texto y abrirlo con Enter, sin sacar el foco de la caja.
 *
 * POR QUÉ EXISTE: En el buscador se sigue escribiendo mientras se elige;
 *            mover el foco a la lista cortaría la escritura. Vuelve al
 *            primero cuando cambia la búsqueda y hace visible el elegido.
 *
 * USADO EN:   components/erp/BuscadorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';

interface Opciones<T> {
  lista: T[];
  // Si cambia (texto o filtro), se vuelve al primero.
  clave: string;
  idDe: (item: T) => string;
  onAbrir: (item: T) => void;
}

export function useEleccionConFlechas<T>({ lista, clave, idDe, onAbrir }: Opciones<T>) {
  const [elegido, setElegido] = useState(0);
  const actual = lista[elegido];

  useEffect(() => setElegido(0), [clave]);
  useEffect(() => {
    if (actual) document.getElementById(idDe(actual))?.scrollIntoView({ block: 'nearest' });
  }, [actual, idDe]);

  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (paso) {
      e.preventDefault();
      setElegido((i) => Math.min(Math.max(i + paso, 0), lista.length - 1));
    } else if (e.key === 'Enter' && actual) {
      e.preventDefault();
      onAbrir(actual);
    }
  };

  return { elegido, setElegido, actual, alTeclear };
}
