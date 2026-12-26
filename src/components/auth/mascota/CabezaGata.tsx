/**
 * CabezaGata.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cara de la gatita: orejas, coronilla oscura, franja blanca, ojos y nariz.
 *
 * POR QUÉ EXISTE: Son los rasgos que la hacen reconocible en sus fotos.
 *
 * DEPENDE DE: lib/pelaje.ts, styles/tokens.ts
 * USADO EN:   components/auth/MascotaEvi.tsx
 * ---------------------------------------------------------------
 */
import type { RefObject } from 'react';
import { cn } from '@/lib/cn';
import { contornoPeludo, pelosSueltos } from '@/lib/pelaje';
import { gata } from '@/styles/tokens';

const CARA = { x: 170, y: 162, rx: 108, ry: 84 };
const OJOS = [124, 216];
// El lado derecho es el izquierdo en espejo.
const ESPEJO = 'matrix(-1 0 0 1 340 0)';

function Oreja({ espejo = false }: { espejo?: boolean }) {
  return (
    <g transform={espejo ? ESPEJO : undefined} strokeLinejoin="round" strokeLinecap="round">
      <path d="M66 132 Q58 70 68 30 Q71 20 82 28 Q120 52 146 88 Z" strokeWidth="4" className="fill-gata-pelo stroke-gata-pelo-sombra" />
      <path d="M80 112 Q74 72 80 48 Q106 66 122 90 Z" className="fill-gata-rosa" />
      <path d="M84 116 Q82 88 94 64 M92 114 Q92 90 108 72 M100 112 Q104 92 120 82 M76 112 Q72 92 80 74" fill="none" strokeWidth="4.5" className="stroke-gata-blanco" />
    </g>
  );
}

function Marcas({ espejo = false }: { espejo?: boolean }) {
  return (
    <g transform={espejo ? ESPEJO : undefined} fill="none" strokeLinecap="round" className="stroke-gata-raya">
      <path d="M142 84 Q132 102 137 122 M121 88 Q110 104 112 120" strokeWidth="7" />
      <path d="M98 168 Q80 172 66 164 M100 184 Q84 194 68 188 M106 200 Q94 212 80 210" strokeWidth="5.5" className="stroke-gata-raya/80" />
      <path d="M96 156 Q88 150 80 140" strokeWidth="4" />
    </g>
  );
}

function CaraBlanca({ id }: { id: string }) {
  return (
    <>
      <path d="M168 100 Q158 126 153 156 Q148 178 122 190 Q98 204 108 228 Q130 252 170 252 Q210 252 232 228 Q242 204 218 190 Q192 178 187 156 Q182 126 172 100 Q170 95 168 100 Z" fill={`url(#${id}-blanco)`} />
      <path d={pelosSueltos({ x: 170, y: 218, rx: 58, ry: 32 }, 3, 20, 9)} strokeWidth="1.2" strokeLinecap="round" className="stroke-gata-crema" />
    </>
  );
}

function Hocico() {
  return (
    <g strokeLinecap="round">
      <path d="M156 194 Q170 187 184 194 Q181 207 170 210 Q159 207 156 194 Z" className="fill-gata-rosa" />
      <path d="M163 195 Q169 192 174 194" fill="none" strokeWidth="2.4" className="stroke-white/70" />
      <path d="M170 210 V217 Q166 229 151 226 M170 217 Q174 229 189 226" fill="none" strokeWidth="2.8" className="stroke-gata-pelo-sombra" />
      <path d="M118 208 Q74 198 30 202 M118 216 Q76 216 36 230 M222 208 Q266 198 310 202 M222 216 Q264 216 304 230" fill="none" strokeWidth="1.8" className="stroke-gata-blanco" />
    </g>
  );
}

function Ojos({ id, pupilas, cerrados }: { id: string; pupilas: RefObject<SVGGElement>; cerrados: boolean }) {
  return (
    <>
      {cerrados && OJOS.map((x) => <path key={x} d={`M${x - 24} 160 Q${x} 180 ${x + 24} 160`} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-gata-raya" />)}
      <g className={cn('origin-center [transform-box:fill-box] motion-safe:animate-parpadeo', cerrados && 'hidden')}>
        {OJOS.map((x) => <ellipse key={x} cx={x} cy="158" rx="25" ry="25" strokeWidth="5" fill={`url(#${id}-ojo)`} className="stroke-gata-raya" />)}
        <g ref={pupilas}>
          {OJOS.map((x) => (
            <g key={x}>
              <circle cx={x} cy="158" r="15.5" className="fill-gata-raya" />
              <circle cx={x + 6} cy="151" r="5.5" className="fill-white" />
              <circle cx={x - 6} cy="165" r="2.5" className="fill-white/80" />
            </g>
          ))}
        </g>
      </g>
    </>
  );
}

export function CabezaGata(p: { id: string; pupilas: RefObject<SVGGElement>; cerrados: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${p.id}-cara`} cx="50%" cy="38%" r="68%">
          <stop offset="0%" stopColor={gata.peloClaro} /><stop offset="60%" stopColor={gata.pelo} /><stop offset="100%" stopColor={gata.peloSombra} />
        </radialGradient>
        <radialGradient id={`${p.id}-ojo`} cx="50%" cy="70%" r="70%">
          <stop offset="0%" stopColor={gata.ojo} /><stop offset="100%" stopColor={gata.ojoSombra} />
        </radialGradient>
      </defs>
      <Oreja /><Oreja espejo />
      <path d={contornoPeludo(CARA, 46, 14)} fill={`url(#${p.id}-cara)`} />
      <path d={pelosSueltos(CARA, 6, 36, 12)} strokeWidth="1.3" strokeLinecap="round" className="stroke-gata-pelo-claro/70" />
      <path d="M134 82 Q170 66 206 82 Q198 100 188 116 Q182 96 170 90 Q158 96 152 116 Q142 100 134 82 Z" className="fill-gata-raya" />
      <Marcas /><Marcas espejo />
      <CaraBlanca id={p.id} />
      <Hocico />
      <Ojos {...p} />
    </>
  );
}
