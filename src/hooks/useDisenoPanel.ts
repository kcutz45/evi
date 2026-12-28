/**
 * useDisenoPanel.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El diseño del Dashboard de este dispositivo: qué widgets, en
 *            qué orden y de qué tamaño. Cada cambio queda guardado.
 *
 * POR QUÉ EXISTE: El teléfono y la computadora no muestran lo mismo: cada
 *            uno guarda el suyo, por empresa.
 *
 * DEPENDE DE: lib/widgetsPanel.ts, zustand (localStorage)
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { agregarWidget, cambiarTamano, DISENO_ORIGINAL, disenoValido, moverWidget, quitarWidget, type ClaveWidget, type WidgetPuesto } from '@/lib/widgetsPanel';

const TELEFONO = '(max-width: 767px)';

interface DisenosState {
  disenos: Record<string, WidgetPuesto[]>;
  // Parte de lo guardado en ese momento: dos cambios seguidos no se pisan.
  editar: (clave: string, original: WidgetPuesto[], cambio: (lista: WidgetPuesto[]) => WidgetPuesto[]) => void;
  restablecer: (clave: string) => void;
}

const useDisenos = create<DisenosState>()(persist((set) => ({
  disenos: {},
  editar: (clave, original, cambio) => set((s) => ({ disenos: { ...s.disenos, [clave]: cambio(disenoValido(s.disenos[clave] ?? original)) } })),
  restablecer: (clave) => set((s) => ({ disenos: Object.fromEntries(Object.entries(s.disenos).filter(([k]) => k !== clave)) })),
}), { name: 'evi-panel-diseno', storage: createJSONStorage(() => localStorage) }));

function escuchar(alCambiar: () => void) {
  const consulta = window.matchMedia(TELEFONO);
  consulta.addEventListener('change', alCambiar);
  return () => consulta.removeEventListener('change', alCambiar);
}

const useEsTelefono = () => useSyncExternalStore(escuchar, () => window.matchMedia(TELEFONO).matches, () => true);

export function useDisenoPanel(companyId: string) {
  const dispositivo = useEsTelefono() ? 'movil' : 'pc';
  const clave = `${companyId}|${dispositivo}`;
  const guardado = useDisenos((s) => s.disenos[clave]);
  const { editar, restablecer } = useDisenos.getState();
  const cambiar = (cambio: (l: WidgetPuesto[]) => WidgetPuesto[]) => editar(clave, DISENO_ORIGINAL[dispositivo], cambio);
  const lista = useMemo(() => (guardado ? disenoValido(guardado) : DISENO_ORIGINAL[dispositivo]), [guardado, dispositivo]);
  return {
    lista,
    cambiado: Boolean(guardado),
    mover: (w: ClaveWidget, alLugarDe: ClaveWidget) => cambiar((l) => moverWidget(l, w, alLugarDe)),
    redimensionar: (w: ClaveWidget) => cambiar((l) => cambiarTamano(l, w)),
    quitar: (w: ClaveWidget) => cambiar((l) => quitarWidget(l, w)),
    agregar: (w: ClaveWidget) => cambiar((l) => agregarWidget(l, w)),
    restablecer: () => restablecer(clave),
  };
}

export type DisenoPanel = ReturnType<typeof useDisenoPanel>;
