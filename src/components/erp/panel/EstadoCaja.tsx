/**
 * EstadoCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pastilla con la caja abierta o cerrada; al tocarla se va a Caja.
 *
 * POR QUÉ EXISTE: Es un estado, no una notificación: se ve siempre.
 *
 * DEPENDE DE: lib/panelHoy.ts
 * USADO EN:   components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { TareaHoy } from '@/lib/panelHoy';

export function EstadoCaja({ turno }: { turno: TareaHoy | undefined }) {
  if (!turno) return null;
  const abierta = turno.tono === 'listo';
  return (
    <Link href={turno.href} title={turno.titulo}
      className={cn('inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-tile px-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-0',
        abierta ? 'text-dark hover:bg-track' : 'text-gold-ink hover:bg-track')}>
      <span aria-hidden className={cn('size-2 rounded-full', abierta ? 'bg-mint' : 'bg-gold')} />
      {abierta ? 'Caja abierta' : 'Caja cerrada'}
    </Link>
  );
}
