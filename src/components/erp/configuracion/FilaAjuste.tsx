/**
 * FilaAjuste.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un ajuste en la lista (abre una hoja o lleva a su pantalla) y el
 *            grupo que los junta.
 *
 * POR QUÉ EXISTE: Todos los ajustes se ven y se tocan igual.
 *
 * USADO EN:   ./PantallaConfiguracion.tsx
 * ---------------------------------------------------------------
 */
import { ChevronRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface FilaAjusteProps {
  Icon: LucideIcon;
  titulo: string;
  detalle: string;
  // Falta hacerlo: el detalle se destaca.
  alerta?: boolean;
  accion?: string;
  href?: string;
  // Sin href ni onClick queda deshabilitada (todavía carga).
  onClick?: () => void;
}

const FILA = 'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary';

export function FilaAjuste({ Icon, titulo, detalle, alerta = false, accion, href, onClick }: FilaAjusteProps) {
  const dentro = (
    <>
      <Icon size={19} strokeWidth={1.75} aria-hidden className="flex-none text-muted" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-dark">{titulo}</span>
        <span className={cn('block break-words text-xs', alerta ? 'font-medium text-gold-ink' : 'text-muted')}>{detalle}</span>
      </span>
      {accion && <span className="flex-none text-sm font-medium text-primary dark:text-dark">{accion}</span>}
      <ChevronRight size={16} aria-hidden className="flex-none text-muted" />
    </>
  );
  if (href) return <li><Link href={href} className={FILA}>{dentro}</Link></li>;
  return <li><button type="button" disabled={!onClick} onClick={onClick} className={FILA}>{dentro}</button></li>;
}

export function GrupoAjustes({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-dark">{titulo}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">{children}</ul>
    </section>
  );
}
