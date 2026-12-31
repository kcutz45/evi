/**
 * useBarraCompacta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo van las barras del ERP en este navegador: la lateral
 *            ancha, compacta (solo íconos) o escondida, y la flotante de
 *            abajo a la vista o escondida.
 *
 * POR QUÉ EXISTE: En PC las tablas piden todo el ancho, y en el teléfono la
 *            barra de abajo tapaba la venta (dueño, 27-dic-2026). Se recuerda
 *            entre pantallas; en Vender empieza escondida.
 *
 * DEPENDE DE: lib/barraInicial.ts
 * USADO EN:   components/erp/BarraErp.tsx, NavInferiorErp.tsx, MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CLAVE_BARRA, quitarMarcaBarra } from '@/lib/barraInicial';
import {
  RUTA_COMPRA_DIRECTA, RUTA_INVENTARIO_INICIAL, RUTA_MOVIMIENTO, RUTA_NUEVA_FACTURA, RUTA_PEDIDO_NUEVO, RUTA_PRODUCTO_NUEVO, RUTA_RECIBIR, RUTA_PRACTICA, RUTA_VENDER,
} from '@/lib/routes';

// Pantallas con sus propios botones fijos abajo: la barra flotante empieza escondida.
const CON_BARRA_PROPIA = [
  RUTA_VENDER, RUTA_PRODUCTO_NUEVO, RUTA_PEDIDO_NUEVO, RUTA_RECIBIR, RUTA_NUEVA_FACTURA, RUTA_COMPRA_DIRECTA, RUTA_MOVIMIENTO, RUTA_INVENTARIO_INICIAL,
  RUTA_PRACTICA,
];

interface BarraState {
  compacta: boolean;
  oculta: boolean;
  flotanteOculta: boolean;
  // En Vender y en los asistentes se abre solo mientras se usa: no se recuerda.
  flotanteEnTarea: boolean;
  alternar: () => void;
  esconder: (oculta: boolean) => void;
  ponerFlotante: (enTarea: boolean, visible: boolean) => void;
}

const useBarra = create<BarraState>()(
  persist(
    (set) => ({
      compacta: false, oculta: false, flotanteOculta: false, flotanteEnTarea: false,
      alternar: () => set((s) => ({ compacta: !s.compacta })),
      esconder: (oculta) => set({ oculta }),
      ponerFlotante: (enTarea, visible) => set(enTarea ? { flotanteEnTarea: visible } : { flotanteOculta: !visible }),
    }),
    {
      name: CLAVE_BARRA, storage: createJSONStorage(() => localStorage),
      partialize: ({ compacta, oculta, flotanteOculta }) => ({ compacta, oculta, flotanteOculta }),
    },
  ),
);

// En el servidor no hay pantalla que medir y useLayoutEffect solo avisaría.
const useAntesDePintar = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Hasta montar se pinta igual que en el servidor (sin error de hidratación).
// El cambio va antes de pintar, junto con quitar la marca de barraInicial.ts.
function useMontado() {
  const [montado, setMontado] = useState(false);
  useAntesDePintar(() => {
    quitarMarcaBarra();
    setMontado(true);
  }, []);
  return montado;
}

export function useBarraCompacta() {
  const { compacta, oculta, alternar, esconder } = useBarra();
  const montado = useMontado();
  return { compacta: montado && compacta, oculta: montado && oculta, alternar, esconder };
}

export function useBarraFlotante(pathname: string) {
  const { flotanteOculta, flotanteEnTarea, ponerFlotante } = useBarra();
  const montado = useMontado();
  const enTarea = CON_BARRA_PROPIA.includes(pathname);
  // Al salir, la próxima vez vuelve a empezar con la pantalla libre.
  useEffect(() => { if (!enTarea) ponerFlotante(true, false); }, [enTarea, ponerFlotante]);
  return {
    enTarea,
    visible: enTarea ? flotanteEnTarea : !(montado && flotanteOculta),
    poner: (visible: boolean) => ponerFlotante(enTarea, visible),
  };
}
