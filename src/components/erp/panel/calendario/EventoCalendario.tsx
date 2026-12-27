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
import { ArrowRight, Check, ClipboardList, HandCoins, Hourglass, Receipt, Truck, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { TEXTO_TIPO, type EventoCalendario, type TipoCalendario } from '@/lib/calendarioDia';
import { fechaCorta } from '@/lib/dates';

export const ESTILO_TIPO: Record<TipoCalendario, { Icon: LucideIcon; fondo: string; tinta: string }> = {
  llega: { Icon: Truck, fondo: 'bg-mint-soft ring-mint-dark/20', tinta: 'text-mint-dark' },
  pedir: { Icon: ClipboardList, fondo: 'bg-primary-soft ring-primary/15', tinta: 'text-primary dark:text-cielo-claro' },
  pagar: { Icon: Receipt, fondo: 'bg-gold-soft ring-gold-dark/20', tinta: 'text-gold-dark' },
  cobrar: { Icon: HandCoins, fondo: 'bg-lila-soft ring-lila-ink/15', tinta: 'text-lila-ink' },
  vence: { Icon: Hourglass, fondo: 'bg-coral-soft ring-coral-ink/15', tinta: 'text-coral-ink' },
};

function Etiqueta({ e, hoy }: { e: EventoCalendario; hoy: string }) {
  if (e.hecho) return <span className="inline-flex items-center gap-1 self-start rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-mint-dark"><Check size={12} strokeWidth={3} aria-hidden /> Listo</span>;
  if (!e.atrasadoDesde) return null;
  return <span className="self-start rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-coral-ink">Desde {fechaCorta(e.atrasadoDesde, hoy)}</span>;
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

export function RenglonEvento({ e, hoy }: { e: EventoCalendario; hoy: string }) {
  const { Icon, fondo, tinta } = ESTILO_TIPO[e.tipo];
  return (
    <li className={cn('flex items-center gap-3 rounded-card p-3 ring-1 ring-inset', fondo, e.hecho && 'opacity-70')}>
      <span className={cn('grid size-9 flex-none place-items-center rounded-tile bg-surface', tinta)}><Icon size={17} aria-hidden /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('text-xs font-semibold', tinta)}>{TEXTO_TIPO[e.tipo].que}</span>
        <span className="break-words text-sm font-semibold leading-tight text-dark">{e.titulo}</span>
        <span className="text-xs text-muted">{e.detalle}</span>
        <Etiqueta e={e} hoy={hoy} />
      </span>
      {!e.hecho && (
        <Link href={e.href} aria-label={`${e.accion}: ${e.titulo}`}
          className="inline-flex min-h-11 flex-none items-center gap-1 rounded-tile bg-surface px-3 text-xs font-semibold text-dark ring-1 ring-line transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9">
          {e.accion} <ArrowRight size={14} aria-hidden />
        </Link>
      )}
    </li>
  );
}
