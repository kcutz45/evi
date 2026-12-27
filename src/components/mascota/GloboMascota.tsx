/**
 * GloboMascota.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pequeño globo de saludo cálido que aparece al pasar el
 *            cursor o enfocar con teclado la mascota flotante.
 *
 * POR QUÉ EXISTE: Comunica calma y disponibilidad en escritorio sin
 *            invadir pantallas táctiles donde no existe estado hover.
 *
 * DEPENDE DE: lib/cn.ts, components/mascota/datosMascota.ts
 * USADO EN:   components/mascota/MascotaFlotante.tsx
 * ---------------------------------------------------------------
 */

import { cn } from '@/lib/cn';
import { MENSAJE_SALUDO_MASCOTA } from './datosMascota';

interface GloboMascotaProps {
  visible: boolean;
}

export function GloboMascota({ visible }: GloboMascotaProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-none absolute bottom-full right-0 mb-2 hidden w-max max-w-[240px] origin-bottom-right transition-all duration-200 ease-out mouse:block',
        visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1.5 scale-95 opacity-0',
      )}
    >
      <div className="flex items-start gap-2 rounded-card bg-surface px-3.5 py-2.5 text-left text-xs font-medium leading-snug text-dark shadow-float ring-1 ring-line">
        <span className="mt-1 size-2 flex-none rounded-full bg-mint" aria-hidden />
        <span>{MENSAJE_SALUDO_MASCOTA}</span>
      </div>
    </div>
  );
}
