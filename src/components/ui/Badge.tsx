/**
 * Badge.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Etiqueta corta de estado ("Activo", "Cerrado", "Pendiente").
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'mint' | 'primary' | 'gold' | 'neutral';

const TONES: Record<BadgeTone, string> = {
  mint: 'bg-mint-soft text-mint-dark ring-1 ring-inset ring-mint-dark/15',
  primary: 'bg-primary-soft text-primary ring-1 ring-inset ring-primary/15',
  gold: 'bg-gold-soft text-gold-ink ring-1 ring-inset ring-gold-dark/20',
  neutral: 'bg-track text-muted ring-1 ring-inset ring-line',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'primary', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex flex-none items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-normal',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
