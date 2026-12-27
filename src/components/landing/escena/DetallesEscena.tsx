/**
 * DetallesEscena.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Sombra de piso adaptable y partículas geométricas sutiles
 *            que acompañan la transformación de la escena al bajar.
 *
 * POR QUÉ EXISTE: Aporta sensación de profundidad y movimiento sin añadir
 *            peso ni ruido visual a los objetos principales del recorrido.
 *
 * DEPENDE DE: components/landing/escena/PiezaMovil.tsx
 * USADO EN:   components/landing/escena/EscenaPortada.tsx
 * ---------------------------------------------------------------
 */

import { PiezaMovil } from './PiezaMovil';

const PARTICULAS = [
  { x: 162, y: 268, r: 9, clase: 'fill-cielo-medio' },
  { x: 642, y: 224, r: 12, clase: 'fill-mint' },
  { x: 256, y: 170, r: 7, clase: 'fill-gold' },
  { x: 562, y: 318, r: 6, clase: 'fill-cielo' },
  { x: 140, y: 420, r: 8, clase: 'fill-mint' },
  { x: 668, y: 396, r: 9, clase: 'fill-gold' },
] as const;

export function SombraEscena() {
  return (
    <g transform="translate(400 742)">
      <PiezaMovil nombre="sombra">
        <ellipse cx="0" cy="0" rx="220" ry="26" className="fill-noche" />
      </PiezaMovil>
    </g>
  );
}

export function ParticulasEscena() {
  return (
    <g transform="translate(400 300)">
      <PiezaMovil nombre="particulas">
        <g transform="translate(-400 -300)">
          {PARTICULAS.map((p) => (
            <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={p.r} className={p.clase} />
          ))}
        </g>
      </PiezaMovil>
    </g>
  );
}
