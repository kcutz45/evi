/**
 * useDisenoPanel.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El diseño del Dashboard de este dispositivo: qué widgets, en
 *            qué orden y de qué tamaño. Cada cambio queda guardado; al
 *            ajustar se puede deshacer el último o cancelar todo.
 *
 * POR QUÉ EXISTE: El teléfono y la computadora no muestran lo mismo: cada
 *            uno guarda el suyo, por empresa.
 *
 * DEPENDE DE: lib/widgetsPanel.ts, zustand (localStorage)
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formasDeAhora, volverAFormas } from '@/hooks/useFormaWidget';
import { agregarWidget, cambiarTamano, DISENO_ORIGINAL, disenoValido, moverWidget, quitarWidget, type ClaveWidget, type Dispositivo, type TamanoWidget, type WidgetPuesto } from '@/lib/widgetsPanel';

const TELEFONO = '(max-width: 767px)';

interface DisenosState {
  disenos: Record<string, WidgetPuesto[]>;
  // Parte de lo guardado en ese momento: dos cambios seguidos no se pisan.
  editar: (clave: string, en: Dispositivo, cambio: (lista: WidgetPuesto[]) => WidgetPuesto[]) => void;
  restablecer: (clave: string) => void;
}

const useDisenos = create<DisenosState>()(persist((set) => ({
  disenos: {},
  editar: (clave, en, cambio) => set((s) => ({ disenos: { ...s.disenos, [clave]: cambio(disenoValido(s.disenos[clave] ?? DISENO_ORIGINAL[en], en)) } })),
  restablecer: (clave) => set((s) => ({ disenos: Object.fromEntries(Object.entries(s.disenos).filter(([k]) => k !== clave)) })),
}), { name: 'evi-panel-diseno', storage: createJSONStorage(() => localStorage) }));

function escuchar(alCambiar: () => void) {
  const consulta = window.matchMedia(TELEFONO);
  consulta.addEventListener('change', alCambiar);
  return () => consulta.removeEventListener('change', alCambiar);
}

const useEsTelefono = () => useSyncExternalStore(escuchar, () => window.matchMedia(TELEFONO).matches, () => true);

interface Foto { disenos: DisenosState['disenos']; formas: ReturnType<typeof formasDeAhora> }
const tomarFoto = (): Foto => ({ disenos: useDisenos.getState().disenos, formas: formasDeAhora() });
const igualQueAhora = (f: Foto) => f.disenos === useDisenos.getState().disenos && f.formas === formasDeAhora();
const volverA = (f: Foto) => { useDisenos.setState({ disenos: f.disenos }); volverAFormas(f.formas); };

// Una foto al tocar «Ajustar» (para cancelar) y otra antes de cada cambio (para deshacer).
function useAjuste() {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  // Tomar un widget y soltarlo en su lugar deja una foto igual a lo que ya hay: no cuenta.
  const distintas = (fotos ?? []).filter((f) => !igualQueAhora(f));
  const ultima = distintas[distintas.length - 1];
  return {
    ajustando: fotos !== null,
    empezar: () => setFotos([tomarFoto()]),
    terminar: () => setFotos(null),
    cancelar: () => { if (fotos?.[0]) volverA(fotos[0]); setFotos(null); },
    anotar: () => { const foto = tomarFoto(); setFotos((x) => x && [...x, foto]); },
    puedeDeshacer: Boolean(ultima),
    deshacer: () => {
      if (!fotos || !ultima) return;
      volverA(ultima);
      // La primera se conserva siempre: es la de «Cancelar».
      setFotos(fotos.slice(0, Math.max(1, fotos.lastIndexOf(ultima))));
    },
  };
}

export function useDisenoPanel(companyId: string) {
  const ajuste = useAjuste();
  const dispositivo: Dispositivo = useEsTelefono() ? 'movil' : 'pc';
  const clave = `${companyId}|${dispositivo}`;
  const guardado = useDisenos((s) => s.disenos[clave]);
  const { editar, restablecer } = useDisenos.getState();
  const cambiar = (cambio: (l: WidgetPuesto[]) => WidgetPuesto[]) => editar(clave, dispositivo, cambio);
  const lista = useMemo(() => (guardado ? disenoValido(guardado, dispositivo) : DISENO_ORIGINAL[dispositivo]), [guardado, dispositivo]);
  const anotado = (cambio: (l: WidgetPuesto[]) => WidgetPuesto[]) => { ajuste.anotar(); cambiar(cambio); };
  return {
    ...ajuste,
    dispositivo,
    lista,
    cambiado: Boolean(guardado),
    // Sin foto propia: al arrastrar se cruza con varios, y todo el arrastre es un solo cambio.
    mover: (w: ClaveWidget, alLugarDe: ClaveWidget) => cambiar((l) => moverWidget(l, w, alLugarDe)),
    redimensionar: (w: ClaveWidget, paso: 1 | -1) => anotado((l) => cambiarTamano(l, w, paso, dispositivo)),
    quitar: (w: ClaveWidget) => anotado((l) => quitarWidget(l, w)),
    agregar: (w: ClaveWidget, tamano: TamanoWidget) => anotado((l) => agregarWidget(l, w, tamano)),
    restablecer: () => { ajuste.anotar(); restablecer(clave); },
  };
}

export type DisenoPanel = ReturnType<typeof useDisenoPanel>;
