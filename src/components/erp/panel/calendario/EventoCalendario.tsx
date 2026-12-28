/**
 * EventoCalendario.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los colores e íconos de cada tipo de pendiente, la tarjeta
 *            corta de la semana y el renglón completo con su botón.
 *
 * POR QUÉ EXISTE: La semana y el detalle del día deben verse iguales: el
 *            mismo color significa lo mismo en los dos lugares.
 *
 * DEPENDE DE: lib/calendarioDia.ts, lib/dates.ts
 * USADO EN:   ./SemanaCalendario.tsx, ./BloqueCalendario.tsx
 * ---------------------------------------------------------------
 */
import { ArrowRight, CalendarHeart, Check, ClipboardList, HandCoins, Hourglass, Receipt, Truck, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { TEXTO_TIPO, type EventoCalendario, type TipoCalendario } from '@/lib/calendarioDia';
import { fechaCorta } from '@/lib/dates';
import { enCascada } from '../../movimiento';

export const ESTILO_TIPO: Record<TipoCalendario, { Icon: LucideIcon; fondo: string; tinta: string }> = {
  llega: { Icon: Truck, fondo: 'bg-mint-soft ring-mint-dark/20', tinta: 'text-mint-dark' },
  pedir: { Icon: ClipboardList, fondo: 'bg-primary-soft ring-primary/15', tinta: 'text-primary dark:text-cielo-claro' },
  pagar: { Icon: Receipt, fondo: 'bg-gold-soft ring-gold-dark/20', tinta: 'text-gold-dark' },
  cobrar: { Icon: HandCoins, fondo: 'bg-lila-soft ring-lila-ink/15', tinta: 'text-lila-ink' },
  vence: { Icon: Hourglass, fondo: 'bg-coral-soft ring-coral-ink/15', tinta: 'text-coral-ink' },
};

export function AvisoFestivo({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <span className={cn('flex items-start gap-1.5 rounded-tile bg-track px-2 py-1.5 text-xs font-semibold text-dark', className)}>
      <CalendarHeart size={14} className="mt-px flex-none" aria-hidden />
      <span className="min-w-0 break-words">{nombre}</span>
    </span>
  );
}

function Etiqueta({ e, hoy }: { e: EventoCalendario; hoy: string }) {
  if (e.hecho) return <span className="inline-flex items-center gap-1 self-start rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-mint-dark"><Check size={12} strokeWidth={3} aria-hidden /> Listo</span>;
  if (!e.atrasadoDesde) return null;
  return <span className="self-start text-xs font-semibold text-coral-ink">Desde {fechaCorta(e.atrasadoDesde, hoy)}</span>;
}

export function TarjetaEvento({ e, hoy }: { e: EventoCalendario; hoy: string }) {
  const { Icon, fondo, tinta } = ESTILO_TIPO[e.tipo];
  return (
    <span className={cn('flex w-full flex-col gap-0.5 rounded-tile p-2 text-left ring-1 ring-inset', fondo, e.hecho && 'opacity-60')}>
      <span className={cn('flex items-center gap-1 text-xs font-semibold', tinta)}><Icon size={13} className="flex-none" aria-hidden />{TEXTO_TIPO[e.tipo].que}</span>
      <span className="line-clamp-2 break-words text-sm font-semibold leading-tight text-dark">{e.titulo}</span>
      <span className="line-clamp-2 text-xs text-muted">{e.detalle}</span>
      <Etiqueta e={e} hoy={hoy} />
    </span>
  );
}

function Contenido({ e, hoy }: { e: EventoCalendario; hoy: string }) {
  const { Icon, tinta } = ESTILO_TIPO[e.tipo];
  return (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className={cn('min-w-0 break-words text-sm font-semibold leading-snug text-dark', e.hecho && 'line-through')}>{e.titulo}</span>
        <span className={cn('inline-flex flex-none items-center gap-1 text-xs leading-snug', tinta)}><Icon size={13} aria-hidden />{TEXTO_TIPO[e.tipo].que}</span>
      </span>
      <span className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 flex-col gap-0.5 text-xs text-muted">{e.detalle}<Etiqueta e={e} hoy={hoy} /></span>
        {!e.hecho && (
          <Link href={e.href} aria-label={`${e.accion}: ${e.titulo}`}
            className="inline-flex min-h-11 flex-none items-center gap-1 rounded-tile text-sm font-semibold text-primary transition-colors hover:underline dark:text-cielo-claro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9">
            {e.accion} <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </span>
    </>
  );
}

// Línea de tiempo del día (referencia del dueño «Today», 28-dic-2026): `sigue` es lo primero por hacer.
export function RenglonEvento({ e, hoy, orden, sigue }: { e: EventoCalendario; hoy: string; orden: number; sigue: boolean }) {
  return (
    <li className={cn('group flex gap-3', enCascada(orden))}>
      <span className="flex w-4 flex-none flex-col items-center gap-1 pt-3.5" aria-hidden>
        <span className={cn('grid size-4 flex-none place-items-center rounded-full border-2 border-primary', e.hecho && 'border-fuerte bg-fuerte text-fuerte-ink')}>
          {e.hecho ? <Check size={10} strokeWidth={4} /> : sigue && <span className="size-2 rounded-full bg-primary" />}
        </span>
        <span className="-mb-3 w-0.5 flex-1 rounded-full bg-primary/30 group-last:hidden" />
      </span>
      <div className={cn('mb-2 flex min-w-0 flex-1 flex-col gap-1.5 rounded-card px-3 pb-1 pt-3 group-last:mb-0', sigue && 'bg-primary-soft', e.hecho && 'opacity-70')}>
        <Contenido e={e} hoy={hoy} />
      </div>
    </li>
  );
}
