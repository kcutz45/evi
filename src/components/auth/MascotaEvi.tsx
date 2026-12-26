/**
 * MascotaEvi.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El gato de la tienda, apoyado en el mostrador: sigue el
 *            cursor con la mirada y cierra los ojos mientras se escribe
 *            el PIN o la contraseña.
 *
 * POR QUÉ EXISTE: Le da vida al acceso y comunica que la clave es
 *            privada. Dibujo propio en SVG, decorativo (aria-hidden).
 *
 * DEPENDE DE: hooks/useMirada.ts
 * USADO EN:   app/(auth)/layout.tsx, components/auth/PortadaAcceso.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMirada } from '@/hooks/useMirada';
import { cn } from '@/lib/cn';

const OJOS = [128, 212];

function Cuerpo() {
  return (
    <>
      <path d="M424 236 C486 240 494 186 466 160" fill="none" strokeWidth="30" strokeLinecap="round"
        className="origin-bottom-left stroke-noche [transform-box:fill-box] motion-safe:animate-cola" />
      <path d="M130 262 C130 150 205 84 306 84 C404 84 446 164 446 262 Z" className="fill-noche" />
      <path d="M262 92 C360 66 430 130 442 222" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-white/15" />
    </>
  );
}

function Cabeza() {
  return (
    <>
      <path d="M72 140 L64 44 Q64 26 80 36 L156 88 Z M268 140 L276 44 Q276 26 260 36 L184 88 Z" className="fill-noche" />
      <path d="M84 104 L79 56 L118 84 Z M256 104 L261 56 L222 84 Z" className="fill-primary" />
      <ellipse cx="170" cy="166" rx="112" ry="90" className="fill-noche" />
      <path d="M92 116 Q124 80 170 78 Q216 80 248 116" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-white/15" />
      <path d="M161 197 Q170 192 179 197 Q176 207 170 208 Q164 207 161 197 Z" className="fill-mint" />
      <path d="M170 208 Q168 220 156 219 M170 208 Q172 220 184 219" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-white/50" />
      <path d="M86 200 L34 190 M86 210 L36 214 M254 200 L306 190 M254 210 L304 214" strokeWidth="2" strokeLinecap="round" className="stroke-white/40" />
    </>
  );
}

function Patas() {
  return (
    <g strokeWidth="2.5" strokeLinecap="round" className="fill-noche stroke-white/20">
      <ellipse cx="106" cy="246" rx="40" ry="20" />
      <ellipse cx="234" cy="246" rx="40" ry="20" />
      <path d="M94 242 V256 M118 242 V256 M222 242 V256 M246 242 V256" fill="none" />
    </g>
  );
}

export function MascotaEvi({ className }: { className?: string }) {
  const { svg, pupilas, discreto } = useMirada();
  return (
    <svg ref={svg} viewBox="20 20 490 246" aria-hidden className={cn('h-auto', className)}>
      <Cuerpo />
      <Cabeza />
      {discreto && OJOS.map((x) => (
        <path key={x} d={`M${x - 24} 162 Q${x} 182 ${x + 24} 162`} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-gold" />
      ))}
      <g className={cn('origin-center [transform-box:fill-box] motion-safe:animate-parpadeo', discreto && 'hidden')}>
        {OJOS.map((x) => <ellipse key={x} cx={x} cy="160" rx="27" ry="30" className="fill-gold" />)}
        <g ref={pupilas}>
          {OJOS.map((x) => (
            <g key={x}>
              <circle cx={x} cy="160" r="16" className="fill-noche" />
              <circle cx={x + 6} cy="153" r="5" className="fill-white" />
            </g>
          ))}
        </g>
      </g>
      <Patas />
    </svg>
  );
}
