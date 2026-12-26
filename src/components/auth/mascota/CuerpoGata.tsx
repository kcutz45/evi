/**
 * CuerpoGata.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cola, lomo atigrado, pecho blanco y patas de la gatita.
 *
 * POR QUÉ EXISTE: Se separa de la cabeza para que cada archivo se lea fácil.
 *
 * DEPENDE DE: lib/pelaje.ts, styles/tokens.ts
 * USADO EN:   components/auth/MascotaEvi.tsx
 * ---------------------------------------------------------------
 */
import { contornoPeludo, pelosSueltos } from '@/lib/pelaje';
import { gata } from '@/styles/tokens';

const LOMO = { x: 318, y: 214, rx: 138, ry: 112 };
const HOMBRO = { x: 226, y: 226, rx: 70, ry: 74 };
const PECHO = { x: 172, y: 248, rx: 82, ry: 50 };

// De la base a la punta; la punta es oscura, como en sus fotos.
const COLA = [
  { x: 440, y: 262, rx: 30, ry: 24 }, { x: 460, y: 246, rx: 29, ry: 25 }, { x: 474, y: 226, rx: 27, ry: 26 },
  { x: 482, y: 204, rx: 25, ry: 26 }, { x: 484, y: 182, rx: 23, ry: 25 }, { x: 480, y: 160, rx: 20, ry: 23 }, { x: 472, y: 142, rx: 15, ry: 19 },
];
const PUNTA = 4;

export function ColaGata() {
  return (
    <g className="origin-bottom-left [transform-box:fill-box] motion-safe:animate-cola">
      {COLA.map((o, i) => (
        <g key={o.y}>
          <path d={contornoPeludo(o, 20, 9)} className={i >= PUNTA ? 'fill-gata-raya' : 'fill-gata-pelo-sombra'} />
          {i % 2 === 1 && i < PUNTA && <ellipse cx={o.x} cy={o.y} rx={o.rx - 2} ry="7" className="fill-gata-raya/60" />}
        </g>
      ))}
      <path d={COLA.map((o) => pelosSueltos(o, 3, 9, 9, 2)).join(' ')} strokeWidth="1.3" strokeLinecap="round" className="stroke-gata-pelo/60" />
    </g>
  );
}

export function LomoGata({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-lomo`} cx="45%" cy="22%" r="80%">
          <stop offset="0%" stopColor={gata.peloClaro} /><stop offset="55%" stopColor={gata.pelo} /><stop offset="100%" stopColor={gata.peloSombra} />
        </radialGradient>
        <radialGradient id={`${id}-blanco`} cx="50%" cy="25%" r="80%">
          <stop offset="0%" stopColor={gata.blanco} /><stop offset="65%" stopColor={gata.blanco} /><stop offset="100%" stopColor={gata.crema} />
        </radialGradient>
      </defs>
      <path d={contornoPeludo(LOMO, 60, 14)} fill={`url(#${id}-lomo)`} />
      <g fill="none" strokeLinecap="round" className="stroke-gata-raya/75">
        <path d="M262 122 Q292 104 338 106 M282 142 Q318 122 372 130" strokeWidth="10" />
        <path d="M328 160 Q372 146 416 168 M330 190 Q382 174 438 206 M344 224 Q392 210 444 242" strokeWidth="8" />
      </g>
      <path d={pelosSueltos(LOMO, 8, 40, 15, 4)} strokeWidth="1.5" strokeLinecap="round" className="stroke-gata-pelo-claro/60" />
      <path d={pelosSueltos({ ...LOMO, x: LOMO.x + 5 }, 7, 34, 13, 4)} strokeWidth="1.3" strokeLinecap="round" className="stroke-gata-raya/40" />
      <path d={contornoPeludo(HOMBRO, 34, 17)} fill={`url(#${id}-blanco)`} />
      <path d={pelosSueltos(HOMBRO, 4, 24, 14)} strokeWidth="1.3" strokeLinecap="round" className="stroke-gata-crema" />
    </>
  );
}

export function PechoGata({ id }: { id: string }) {
  return (
    <>
      <path d={contornoPeludo(PECHO, 32, 16)} fill={`url(#${id}-blanco)`} />
      <path d={pelosSueltos(PECHO, 4, 26, 13)} strokeWidth="1.3" strokeLinecap="round" className="stroke-gata-crema" />
    </>
  );
}

export function PatasGata({ id }: { id: string }) {
  return (
    <g strokeLinecap="round">
      {[122, 218].map((x) => (
        <g key={x}>
          <path d={contornoPeludo({ x, y: 282, rx: 38, ry: 17 }, 24, 5)} fill={`url(#${id}-blanco)`} />
          <path d={`M${x - 11} 280 V292 M${x + 11} 280 V292`} fill="none" strokeWidth="2.4" className="stroke-gata-pelo-claro" />
        </g>
      ))}
    </g>
  );
}
