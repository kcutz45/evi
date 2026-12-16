/**
 * useBuscadorAbierto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Si el buscador global del ERP está abierto, y el atajo
 *            Ctrl+K (o ⌘K) para abrirlo desde cualquier pantalla.
 *
 * POR QUÉ EXISTE: Lo abren botones en lugares distintos (barra lateral
 *            en PC, encabezado en celular) y se pinta una sola vez en el
 *            marco del ERP: el estado tiene que ser compartido.
 *
 * USADO EN:   components/erp/MarcoErp.tsx, BarraErp.tsx, BuscadorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';
import { create } from 'zustand';

interface BuscadorState {
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
}

export const useBuscadorAbierto = create<BuscadorState>()((set) => ({
  abierto: false,
  abrir: () => set({ abierto: true }),
  cerrar: () => set({ abierto: false }),
}));

// Se registra una vez en el marco del ERP.
export function useAtajoBuscador() {
  const abrir = useBuscadorAbierto((s) => s.abrir);
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        // Ctrl+K en el navegador lleva a la barra de direcciones: aquí abre el buscador.
        e.preventDefault();
        abrir();
      }
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abrir]);
}
