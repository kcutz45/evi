/**
 * TarjetaChica.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Widget de tamaño chico: un nombre, un dato y una línea de apoyo.
 *
 * POR QUÉ EXISTE: Todos los widgets chicos comparten la misma forma; así
 *            se acomodan de dos en dos en teléfono y de cuatro en cuatro en PC.
 *
 * DEPENDE DE: next/link
 * USADO EN:   ./*.tsx, ../calendario/BloqueCalendario.tsx
 * ---------------------------------------------------------------
 */
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

interface TarjetaChicaProps {
  titulo: string;
  valor: string;
  detalle: string;
  Icon: LucideIcon;
  // El detalle pide atención (vencidos, saldo negativo).
  atender?: boolean;
  // El valor es un nombre y no una cifra: puede ocupar dos líneas.
  esNombre?: boolean;
  href?: string;
  onClick?: () => void;
}

const CAJA = 'flex h-full w-full min-w-0 flex-col rounded-sheet bg-surface p-3.5 text-left text-dark ring-1 ring-line transition-colors hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:p-5';

export function TarjetaChica({ titulo, valor, detalle, Icon, atender, esNombre, href, onClick }: TarjetaChicaProps) {
  const contenido = (
    <>
      <span className="flex items-center justify-between gap-2 text-muted">
        <span className="min-w-0 truncate text-sm font-medium">{titulo}</span>
        <Icon size={18} strokeWidth={1.75} className="flex-none" aria-hidden />
      </span>
      <span className={cn('mt-2 font-semibold leading-tight tracking-tight', esNombre ? 'line-clamp-2 text-base md:text-lg' : 'tabular whitespace-nowrap text-xl md:text-2xl')}>{valor}</span>
      <span className={cn('tabular mt-auto pt-2 text-xs leading-snug', atender ? 'font-medium text-gold-ink' : 'text-muted')}>{detalle}</span>
    </>
  );
  if (href) return <Link href={href} className={CAJA}>{contenido}</Link>;
  return <button type="button" onClick={onClick} className={CAJA}>{contenido}</button>;
}
