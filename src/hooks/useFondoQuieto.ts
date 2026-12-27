/**
 * useFondoQuieto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mientras hay una ventana abierta, deja quieta la página de
 *            atrás y le dice al CSS cuánto alto queda libre sobre el teclado.
 *
 * POR QUÉ EXISTE: En Safari de iPhone el teclado no encoge `100dvh` ni
 *            `fixed`: la hoja quedaba debajo y se movía el fondo. El alto real
 *            solo lo sabe `visualViewport`; se pasa en variables CSS
 *            (`--vv-altura`, `--vv-top`) que usa `.ventana-marco`.
 *
 * USADO EN:   hooks/useVentana.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';

const CLASE = 'con-ventana';
const CAMPOS = 'input, select, textarea';
// Margen para no confundir un redondeo con el zoom de dos dedos.
const ZOOM_MINIMO = 1.01;

// Hay hojas sobre hojas: solo la última en cerrarse suelta el fondo.
let abiertas = 0;

function medir() {
  const vista = window.visualViewport;
  if (!vista) return;
  // Con zoom de dos dedos la vista se achica sin que haya teclado: se descuenta.
  const conZoom = vista.scale > ZOOM_MINIMO;
  const raiz = document.documentElement.style;
  raiz.setProperty('--vv-altura', `${Math.round(vista.height * vista.scale)}px`);
  raiz.setProperty('--vv-top', `${conZoom ? 0 : Math.round(vista.offsetTop)}px`);
}

// Al salir el teclado la hoja se encoge: el campo que se está llenando sigue a la vista.
function alCambiarAlto() {
  medir();
  const activo = document.activeElement;
  if (activo?.matches(CAMPOS) && activo.closest('[role="dialog"]')) activo.scrollIntoView({ block: 'nearest' });
}

function empezar() {
  document.documentElement.classList.add(CLASE);
  medir();
  window.visualViewport?.addEventListener('resize', alCambiarAlto);
  window.visualViewport?.addEventListener('scroll', medir);
}

function terminar() {
  window.visualViewport?.removeEventListener('resize', alCambiarAlto);
  window.visualViewport?.removeEventListener('scroll', medir);
  const raiz = document.documentElement;
  raiz.classList.remove(CLASE);
  raiz.style.removeProperty('--vv-altura');
  raiz.style.removeProperty('--vv-top');
}

export function useFondoQuieto() {
  useEffect(() => {
    abiertas += 1;
    if (abiertas === 1) empezar();
    return () => {
      abiertas -= 1;
      if (abiertas === 0) terminar();
    };
  }, []);
}
