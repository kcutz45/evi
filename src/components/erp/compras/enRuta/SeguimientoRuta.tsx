/**
 * SeguimientoRuta.tsx
 *
 * PROPÓSITO:  Línea de seguimiento: puntos unidos por una línea punteada, con el camión
 *             donde va el pedido.
 * POR QUÉ EXISTE: Referencia del dueño «My Shipping» (26-dic-2026): saber de un vistazo
 *             cómo va, sin leer.
 * DEPENDE DE: lib/comprasEnRuta.ts (ETAPAS_RUTA)
 * USADO EN:   compras/enRuta/TarjetaEnRuta.tsx, DetalleEnRuta.tsx
 */
import { Check, Truck } from 'lucide-react';
import { Fragment } from 'react';
import { cn } from '@/lib/cn';
import { ETAPAS_RUTA } from '@/lib/comprasEnRuta';

function Tramo({ hecho, enCurso }: { hecho: boolean; enCurso: boolean }) {
  return (
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1 min-w-3 flex-1" aria-hidden>
      <line x1={0} x2={100} y1={2} y2={2} vectorEffect="non-scaling-stroke" strokeDasharray="3 4" strokeLinecap="round"
        className={cn('stroke-2', hecho || enCurso ? 'stroke-primary' : 'stroke-muted-faint', enCurso && 'motion-safe:animate-dash')} />
    </svg>
  );
}

function Punto({ i, actual, tarde }: { i: number; actual: number; tarde: boolean }) {
  if (i === actual) return <span className={cn('grid size-9 flex-none place-items-center rounded-full', tarde ? 'bg-gold text-black' : 'bg-primary text-white')}><Truck size={17} aria-hidden /></span>;
  return (
    <span className={cn('grid size-6 flex-none place-items-center rounded-full', i < actual ? 'bg-primary-soft text-primary ring-2 ring-primary' : 'bg-track text-muted-faint')}>
      <Check size={13} strokeWidth={2.5} aria-hidden />
    </span>
  );
}

export function SeguimientoRuta({ actual, tarde, conTextos = false }: { actual: number; tarde: boolean; conTextos?: boolean }) {
  return (
    <div role="img" aria-label={`Etapa: ${ETAPAS_RUTA[actual]}`} className="flex flex-col gap-2">
      <div className="flex min-h-9 items-center gap-1.5">
        {ETAPAS_RUTA.map((texto, i) => (
          <Fragment key={texto}>
            {i > 0 && <Tramo hecho={i <= actual} enCurso={i === actual + 1} />}
            <Punto i={i} actual={actual} tarde={tarde} />
          </Fragment>
        ))}
      </div>
      {conTextos && (
        <div className="flex justify-between gap-2 text-xs">
          {ETAPAS_RUTA.map((texto, i) => <span key={texto} className={i === actual ? 'font-semibold text-dark' : 'text-muted'}>{texto}</span>)}
        </div>
      )}
    </div>
  );
}
