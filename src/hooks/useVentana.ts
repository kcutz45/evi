/**
 * useVentana.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que toda ventana necesita con teclado: tomar el foco al
 *            abrir, mantener Tab adentro, cerrar con Esc y devolver el
 *            foco a donde estaba.
 *
 * POR QUÉ EXISTE: Sin esto, Tab se iba a la página de atrás (invisible
 *            detrás del fondo oscuro) y Esc no hacía nada. El foco inicial
 *            va al panel y no a un campo: en el celular no abre el teclado
 *            sin que el usuario lo pida.
 *
 * DEPENDE DE: hooks/useFondoQuieto.ts
 * USADO EN:   components/ui/MarcoHoja.tsx, components/ui/PantallaPasoAPaso.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { useFondoQuieto } from './useFondoQuieto';

const ENFOCABLES = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
].join(', ');

function mantenerTabAdentro(e: KeyboardEvent, panel: HTMLElement) {
  const items = [...panel.querySelectorAll<HTMLElement>(ENFOCABLES)].filter((el) => el.offsetParent !== null);
  const primero = items[0];
  const ultimo = items[items.length - 1];
  if (!primero || !ultimo) return e.preventDefault();
  const activo = document.activeElement;
  const afuera = !panel.contains(activo) || activo === panel;
  if (afuera || (!e.shiftKey && activo === ultimo)) {
    e.preventDefault();
    (e.shiftKey ? ultimo : primero).focus();
  } else if (e.shiftKey && activo === primero) {
    e.preventDefault();
    ultimo.focus();
  }
}

// onEscape undefined: Esc no hace nada aquí (lo maneja el contenido).
export function useVentana<T extends HTMLElement>(onEscape?: () => void) {
  useFondoQuieto();
  const ref = useRef<T>(null);
  const escapar = useRef(onEscape);
  escapar.current = onEscape;
  // El botón que abrió la ventana se guarda al primer render: si se lee en el efecto, un
  // autoFocus de adentro ya movió el foco y al cerrar no había a dónde volver.
  const abridor = useRef(typeof document === 'undefined' ? null : document.activeElement);

  useEffect(() => {
    const panel = ref.current;
    const previo = abridor.current instanceof HTMLElement ? abridor.current : null;
    // Si un autoFocus de adentro ya tomó el foco (buscador de cliente, Ctrl+K), no se lo quita.
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') escapar.current?.();
      if (e.key === 'Tab' && panel) mantenerTabAdentro(e, panel);
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      // Solo al cerrar de verdad (el panel ya salió del DOM). En desarrollo, StrictMode desmonta y
      // vuelve a montar: devolver el foco ahí le quitaba el autoFocus al buscador de adentro.
      if (!panel?.isConnected) previo?.focus?.({ preventScroll: true });
    };
  }, []);

  return ref;
}
