/**
 * VacioErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado vacío unificado del ERP: ícono o gatita, título
 *            opcional, mensaje y acción opcional, con variante
 *            normal (tarjeta) y compacta (adentro de una tarjeta/hoja).
 *
 * POR QUÉ EXISTE: Punto 55: había ~30 vacíos escritos distinto (`<p>`
 *            suelto, cajas con o sin ícono). Un solo componente los
 *            muestra parejos con el mismo lenguaje de EstadoErp.
 *
 * DEPENDE DE: components/mascota/Gatita.tsx, lib/cn.ts, lucide-react
 * USADO EN:   pantallas y listas de components/erp/
 * ---------------------------------------------------------------
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Gatita, type PoseGatita } from '@/components/mascota/Gatita';
import { cn } from '@/lib/cn';

interface VacioErpProps {
  Icon?: LucideIcon;
  // En lugar del ícono, cuando la pantalla entera está vacía: siesta (sin datos) o feliz (todo al día).
  // Una búsqueda sin resultados o un error conservan su ícono.
  gatita?: PoseGatita;
  titulo?: string;
  mensaje?: ReactNode;
  accion?: ReactNode;
  // true cuando ya vive dentro de una tarjeta, sección u hoja (evita tarjeta dentro de tarjeta).
  compacto?: boolean;
  className?: string;
}

function MarcoIcono({ Icon, compacto }: { Icon: LucideIcon; compacto: boolean }) {
  return (
    <div className={cn('grid place-items-center text-muted ring-1 ring-line', compacto ? 'size-10 rounded-tile bg-surface' : 'size-12 rounded-card bg-light')}>
      <Icon size={compacto ? 20 : 24} strokeWidth={1.7} aria-hidden />
    </div>
  );
}

export function VacioErp({ Icon, gatita, titulo, mensaje, accion, compacto = false, className }: VacioErpProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center text-center',
        compacto ? 'gap-2 rounded-tile bg-light px-4 py-6' : 'gap-3 rounded-sheet bg-surface px-6 py-10 shadow-card ring-1 ring-line',
        className,
      )}
    >
      {gatita && <Gatita pose={gatita} className="h-20 w-auto" />}
      {Icon && !gatita && <MarcoIcono Icon={Icon} compacto={compacto} />}
      {titulo && <h2 className={cn('font-semibold tracking-tight text-dark', compacto ? 'text-base' : 'text-lg')}>{titulo}</h2>}
      {mensaje && (
        <p className={cn('max-w-md leading-relaxed', !compacto && !titulo ? 'text-base font-medium text-dark' : 'text-sm font-normal text-muted')}>
          {mensaje}
        </p>
      )}
      {accion && <div className="mt-0.5 flex flex-wrap justify-center gap-2">{accion}</div>}
    </div>
  );
}
