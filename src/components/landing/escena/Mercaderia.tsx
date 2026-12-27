/**
 * Mercaderia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los cuatro productos dibujados de la portada (frasco, caja,
 *            botella y lata), centrados en 0,0, y sus degradados.
 *
 * POR QUÉ EXISTE: Dibujo propio en SVG: nítido, liviano y sin marcas de terceros.
 *
 * DEPENDE DE: styles/tokens.ts
 * USADO EN:   components/landing/Hero.tsx, components/landing/escena/EscenaPortada.tsx
 * ---------------------------------------------------------------
 */

import { gata, marca } from '@/styles/tokens';

// Luz desde la izquierda: claro, color, sombra. Es lo que da volumen.
const VOLUMENES = [
  { id: 'v-frasco', tonos: [marca.cieloClaro, marca.cielo, marca.primaryDeep] },
  { id: 'v-blanco', tonos: [marca.cieloPalido, gata.blanco, marca.cieloClaro] },
  { id: 'v-botella', tonos: [marca.mint, marca.mint, marca.mintInk] },
  { id: 'v-lata', tonos: [gata.blanco, marca.gold, gata.pelo] },
  { id: 'v-metal', tonos: [marca.cieloPalido, marca.mutedFaint, marca.primaryDark] },
];

export const PRODUCTOS = { frasco: Frasco, caja: CajaTabletas, botella: Botella, lata: Lata };
export type NombreProducto = keyof typeof PRODUCTOS;

// Una sola vez por página: los degradados se comparten entre todos los dibujos.
export function Degradados() {
  return (
    <svg aria-hidden className="pointer-events-none absolute size-0">
      <defs>
        {VOLUMENES.map(({ id, tonos }) => (
          <linearGradient key={id} id={id}>
            <stop offset="0%" stopColor={tonos[0]} /><stop offset="38%" stopColor={tonos[1]} /><stop offset="100%" stopColor={tonos[2]} />
          </linearGradient>
        ))}
        <linearGradient id="v-carton" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={gata.crema} /><stop offset="100%" stopColor={gata.peloClaro} />
        </linearGradient>
        <linearGradient id="v-carton-dentro" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={gata.pelo} /><stop offset="100%" stopColor={gata.peloSombra} />
        </linearGradient>
        <linearGradient id="v-equipo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={marca.primary} /><stop offset="100%" stopColor={marca.noche} />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Frasco() {
  return (
    <g>
      <rect x="-30" y="-72" width="60" height="28" rx="6" fill="url(#v-blanco)" />
      <path d="M-20 -72v28M-7 -72v28M7 -72v28M20 -72v28" strokeWidth="1.5" className="stroke-cielo-claro" />
      <path d="M-26 -44h52q18 6 18 24v76q0 16-16 16h-56q-16 0-16-16v-76q0-18 18-24z" fill="url(#v-frasco)" />
      <rect x="-44" y="-8" width="88" height="54" fill="url(#v-blanco)" />
      <path d="M-30 8h40M-30 20h58M-30 32h28" strokeWidth="5" strokeLinecap="round" className="stroke-primary/70" />
      <path d="M-34 -22v82" strokeWidth="5" strokeLinecap="round" className="stroke-white/40" />
    </g>
  );
}

function CajaTabletas() {
  return (
    <g>
      <path d="M-52 -42l14 -14h104l-14 14z" className="fill-cielo-palido" />
      <path d="M52 -42l14 -14v84l-14 14z" className="fill-cielo-medio" />
      <rect x="-52" y="-42" width="104" height="84" fill="url(#v-blanco)" />
      <rect x="-52" y="14" width="104" height="28" className="fill-cielo" />
      <path d="M-28 -28v26M-41 -15h26" strokeWidth="9" strokeLinecap="round" className="stroke-mint" />
      <path d="M-2 -20h40M-2 -8h26" strokeWidth="5" strokeLinecap="round" className="stroke-primary/70" />
    </g>
  );
}

function Botella() {
  return (
    <g>
      <rect x="-13" y="-92" width="26" height="16" rx="4" className="fill-noche" />
      <path d="M-11 -76h22v20q0 12 12 24t12 28v64q0 12-12 12h-46q-12 0-12-12v-64q0-16 12-28t12-24z" fill="url(#v-botella)" />
      <rect x="-35" y="0" width="70" height="42" fill="url(#v-blanco)" />
      <circle cx="0" cy="21" r="13" className="fill-mint" />
      <path d="M-25 -4v68" strokeWidth="5" strokeLinecap="round" className="stroke-white/50" />
    </g>
  );
}

function Lata() {
  return (
    <g>
      <rect x="-42" y="-52" width="84" height="108" rx="8" fill="url(#v-lata)" />
      <ellipse cx="0" cy="-52" rx="42" ry="11" fill="url(#v-metal)" />
      <ellipse cx="0" cy="-52" rx="31" ry="7" className="fill-cielo-claro" />
      <path d="M-42 54q42 18 84 0v6q-42 18-84 0z" fill="url(#v-metal)" />
      <path d="M-42 -18q42 18 84 0v44q-42 18-84 0z" fill="url(#v-blanco)" />
      <path d="M-20 8q20 8 40 0M-14 21q14 5 28 0" strokeWidth="5" strokeLinecap="round" fill="none" className="stroke-primary/70" />
    </g>
  );
}
