/**
 * useAtajosVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Teclas globales del punto de venta en PC: F2 vuelve al
 *            buscador, F6 abre Promos, F7 abre Resumen ampliado, F8
 *            abre Cliente (NIT) y F9 abre Cobrar.
 *
 * POR QUÉ EXISTE: En caja no se suelta el teclado ni el lector. Con una
 *            ventana modal abierta las teclas globales se pausan para
 *            que la ventana use sus propias teclas.
 *
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';

interface Atajos {
  activo: boolean;
  onBuscar: () => void;
  onPromos: () => void;
  onResumen: () => void;
  onCliente: () => void;
  onCobrar: () => void;
}

export function useAtajosVenta(atajos: Atajos) {
  const actual = useRef(atajos);
  actual.current = atajos;
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const a = actual.current;
      // Hay ventanas que abre una fila del ticket: se nota por el diálogo en pantalla.
      if (document.querySelector('[role="dialog"]')) return;
      if (!a.activo || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const mapa: Record<string, (() => void) | undefined> = {
        F2: a.onBuscar, F6: a.onPromos, F7: a.onResumen, F8: a.onCliente, F9: a.onCobrar,
      };
      const accion = mapa[e.key];
      if (!accion) return;
      e.preventDefault();
      accion();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);
}
