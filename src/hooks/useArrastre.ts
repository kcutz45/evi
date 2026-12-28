/**
 * useArrastre.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Arrastrar un widget con el dedo o el mouse, y que los demás se
 *            deslicen a su nuevo lugar.
 *
 * POR QUÉ EXISTE: Mover con flechas era lento; el dueño lo quiere como en el
 *            teléfono (28-dic-2026). Se escucha en la ventana y no en el
 *            botón: al reacomodar, el widget cambia de sitio en la página.
 *
 * DEPENDE DE: lib/widgetsPanel.ts
 * USADO EN:   components/erp/panel/widgets/CuadriculaWidgets.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { esClaveWidget, type ClaveWidget } from '@/lib/widgetsPanel';

const BORDE = 90;
const PASO_SCROLL = 14;
const DURACION_MS = 220;

// Por su lugar en la cuadrícula y no por lo que se ve: mientras se deslizan, lo que
// hay bajo el dedo engaña y el cambio se regresaba solo.
function widgetEn(x: number, y: number): ClaveWidget | null {
  const bajo = [...document.querySelectorAll<HTMLElement>('[data-widget]')].find((el) => {
    const caja = el.parentElement;
    if (!caja) return false;
    const { left, top } = caja.getBoundingClientRect();
    const dx = x - left - (el.offsetLeft - caja.offsetLeft);
    const dy = y - top - (el.offsetTop - caja.offsetTop);
    return dx >= 0 && dy >= 0 && dx < el.offsetWidth && dy < el.offsetHeight;
  });
  const clave = bajo?.dataset.widget ?? '';
  return esClaveWidget(clave) ? clave : null;
}

function desplazarSiHaceFalta(y: number) {
  const paso = y < BORDE ? -PASO_SCROLL : y > window.innerHeight - BORDE ? PASO_SCROLL : 0;
  if (paso) document.querySelector('main')?.scrollBy(0, paso);
}

export function useArrastre(mover: (w: ClaveWidget, alLugarDe: ClaveWidget) => void) {
  const [moviendo, setMoviendo] = useState<ClaveWidget | null>(null);
  const moverRef = useRef(mover);
  moverRef.current = mover;
  useEffect(() => {
    if (!moviendo) return;
    // Hasta salir de un widget no se cambia otra vez con él: evita que vayan y vengan.
    let ultimo: ClaveWidget | null = null;
    const alMover = (e: PointerEvent) => {
      desplazarSiHaceFalta(e.clientY);
      const sobre = widgetEn(e.clientX, e.clientY);
      if (sobre === ultimo) return;
      ultimo = sobre;
      if (sobre && sobre !== moviendo) moverRef.current(moviendo, sobre);
    };
    const soltar = () => setMoviendo(null);
    window.addEventListener('pointermove', alMover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    return () => {
      window.removeEventListener('pointermove', alMover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
  }, [moviendo]);
  return { moviendo, tomar: setMoviendo };
}

/** Cuando cambia el acomodo, cada widget se desliza desde donde estaba. */
export function useAcomodo(ref: RefObject<HTMLElement>, firma: string) {
  const antes = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.querySelectorAll<HTMLElement>('[data-widget]').forEach((el) => {
      const clave = el.dataset.widget ?? '';
      const ahora = { x: el.offsetLeft, y: el.offsetTop };
      const previo = antes.current.get(clave);
      antes.current.set(clave, ahora);
      if (quieto || !previo || (previo.x === ahora.x && previo.y === ahora.y)) return;
      el.animate([{ transform: `translate(${previo.x - ahora.x}px, ${previo.y - ahora.y}px)` }, { transform: 'none' }], { duration: DURACION_MS, easing: 'ease-out' });
    });
  }, [ref, firma]);
}
