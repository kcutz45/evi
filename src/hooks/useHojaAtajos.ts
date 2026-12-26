/**
 * useHojaAtajos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Si la hoja «Atajos de teclado» está abierta, y las teclas
 *            «?» y Ctrl+/ (o ⌘/) para abrirla desde cualquier pantalla.
 *
 * POR QUÉ EXISTE: La abren la tecla (en todo el ERP) y un botón en
 *            Vender, pero se pinta una sola vez en el marco del ERP: el
 *            estado tiene que ser compartido, igual que el buscador.
 *
 * DEPENDE DE: zustand
 * USADO EN:   components/erp/MarcoErp.tsx, components/erp/BotonAtajos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';
import { create } from 'zustand';

interface HojaAtajosState {
  abierta: boolean;
  abrir: () => void;
  cerrar: () => void;
}

export const useHojaAtajos = create<HojaAtajosState>()((set) => ({
  abierta: false,
  abrir: () => set({ abierta: true }),
  cerrar: () => set({ abierta: false }),
}));

// «?» se escribe en buscadores y notas: ahí no abre nada.
function escribiendo(destino: EventTarget | null): boolean {
  if (!(destino instanceof HTMLElement)) return false;
  return destino.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(destino.tagName);
}

// Se registra una vez en el marco del ERP.
export function useAtajoHojaAtajos() {
  const abrir = useHojaAtajos((s) => s.abrir);
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const conCtrl = (e.ctrlKey || e.metaKey) && !e.altKey && e.key === '/';
      const pregunta = e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !escribiendo(e.target);
      if (!conCtrl && !pregunta) return;
      e.preventDefault();
      abrir();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abrir]);
}
