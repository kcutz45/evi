/**
 * useEscenaPortada.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mueve las piezas SVG y la barra de avance de la portada
 *            según el desplazamiento, y permite saltar a cualquier paso.
 *
 * POR QUÉ EXISTE: Cambia atributos SVG directo, un cuadro por vez, sin
 *            repintar React: así va fluido en teléfonos sencillos. Con
 *            «reducir movimiento» salta de paso en paso en vez de animar.
 *
 * DEPENDE DE: lib/escenaPortada.ts
 * USADO EN:   components/landing/Recorrido.tsx
 * ---------------------------------------------------------------
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ULTIMO_PASO, anchoProgreso, momentoDe, posar, type Pieza } from '@/lib/escenaPortada';

function pintarEscena(el: HTMLElement, piezas: SVGGElement[], barras: SVGRectElement[], quieto: boolean): number {
  const caja = el.getBoundingClientRect();
  const t = momentoDe(caja.top, caja.height, window.innerHeight);
  const actual = Math.round(t);
  const instante = quieto ? actual : t;
  piezas.forEach((pieza) => {
    const { transform, opacity } = posar(pieza.dataset.pieza as Pieza, instante);
    pieza.setAttribute('transform', transform);
    pieza.setAttribute('opacity', opacity);
  });
  barras.forEach((barra) => {
    const total = Number(barra.dataset.progreso) || 160;
    barra.setAttribute('width', String(anchoProgreso(instante, total)));
  });
  return actual;
}

export function useEscenaPortada() {
  const seccion = useRef<HTMLElement>(null);
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    const el = seccion.current;
    if (!el) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
    const piezas = Array.from(el.querySelectorAll<SVGGElement>('[data-pieza]'));
    const barras = Array.from(el.querySelectorAll<SVGRectElement>('[data-progreso]'));
    let cuadro = 0;
    const pintar = () => {
      cuadro = 0;
      setPaso(pintarEscena(el, piezas, barras, quieto.matches));
    };
    const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(pintar); };
    pintar();
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
    };
  }, []);

  const irAPaso = useCallback((indice: number) => {
    const el = seccion.current;
    if (!el) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
    const recorrido = Math.max(0, el.offsetHeight - window.innerHeight);
    const destino = el.offsetTop + (indice / ULTIMO_PASO) * recorrido;
    window.scrollTo({ top: destino, behavior: quieto.matches ? 'auto' : 'smooth' });
  }, []);

  return { seccion, paso, irAPaso };
}
