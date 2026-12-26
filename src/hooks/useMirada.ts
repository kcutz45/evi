/**
 * useMirada.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Hacer que unas pupilas (grupos SVG) sigan el cursor y, sin
 *            cursor, el campo activo. También dice si se está
 *            escribiendo una clave (`discreto`).
 *
 * POR QUÉ EXISTE: Pedido del dueño: inicio de sesión animado. Mueve el
 *            atributo `transform` directo, sin repintar React en cada
 *            cuadro. Con «reducir movimiento» las pupilas quedan quietas.
 *
 * DEPENDE DE: nada del proyecto
 * USADO EN:   components/auth/MascotaEvi.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

// Recorrido máximo de la pupila y distancia (px) a la que ya lo alcanza.
const RECORRIDO = 9;
const DISTANCIA_PLENA = 320;
const SUAVIDAD = 0.14;
const QUIETO = 0.05;

interface Punto { x: number; y: number }

function haciaDonde(svg: SVGSVGElement, objetivo: Punto): Punto {
  const caja = svg.getBoundingClientRect();
  const dx = objetivo.x - (caja.left + caja.width / 2);
  const dy = objetivo.y - (caja.top + caja.height / 2);
  const largo = Math.hypot(dx, dy) || 1;
  const fuerza = Math.min(1, largo / DISTANCIA_PLENA) * RECORRIDO;
  return { x: (dx / largo) * fuerza, y: (dy / largo) * fuerza };
}

// Devuelve `mirar(punto)`, que lleva las pupilas con suavidad, y `parar`.
function crearMirada(svg: RefObject<SVGSVGElement>, pupilas: RefObject<SVGGElement>) {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const actual: Punto = { x: 0, y: 0 };
  let meta: Punto = { x: 0, y: 0 };
  let cuadro = 0;
  const mover = () => {
    actual.x += (meta.x - actual.x) * SUAVIDAD;
    actual.y += (meta.y - actual.y) * SUAVIDAD;
    pupilas.current?.setAttribute('transform', `translate(${actual.x.toFixed(2)} ${actual.y.toFixed(2)})`);
    const falta = Math.hypot(meta.x - actual.x, meta.y - actual.y);
    cuadro = falta > QUIETO ? requestAnimationFrame(mover) : 0;
  };
  const mirar = (p: Punto) => {
    if (quieto || !svg.current) return;
    meta = haciaDonde(svg.current, p);
    if (!cuadro) cuadro = requestAnimationFrame(mover);
  };
  return { mirar, parar: () => cancelAnimationFrame(cuadro) };
}

const esClave = (el: EventTarget | null) => el instanceof HTMLInputElement && el.autocomplete.includes('password');

export function useMirada() {
  const svg = useRef<SVGSVGElement>(null);
  const pupilas = useRef<SVGGElement>(null);
  const [discreto, setDiscreto] = useState(false);

  useEffect(() => {
    const { mirar, parar } = crearMirada(svg, pupilas);
    const alMover = (e: PointerEvent) => mirar({ x: e.clientX, y: e.clientY });
    const alEnfocar = () => {
      const el = document.activeElement;
      setDiscreto(esClave(el));
      if (!(el instanceof HTMLInputElement)) return;
      const caja = el.getBoundingClientRect();
      mirar({ x: caja.left + caja.width / 2, y: caja.top });
    };
    const alSalir = (e: FocusEvent) => { if (!esClave(e.relatedTarget)) setDiscreto(false); };
    alEnfocar();
    window.addEventListener('pointermove', alMover, { passive: true });
    document.addEventListener('focusin', alEnfocar);
    document.addEventListener('focusout', alSalir);
    return () => {
      parar();
      window.removeEventListener('pointermove', alMover);
      document.removeEventListener('focusin', alEnfocar);
      document.removeEventListener('focusout', alSalir);
    };
  }, []);

  return { svg, pupilas, discreto };
}
