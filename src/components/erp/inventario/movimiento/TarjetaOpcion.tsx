/**
 * TarjetaOpcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una opción grande para tocar: ícono, título, explicación y,
 *            si hace falta, un ejemplo.
 *
 * POR QUÉ EXISTE: En los pasos de ajuste, merma y traslado se elige con
 *            un toque y leyendo qué significa cada opción, no adivinando
 *            por una palabra suelta.
 *
 * USADO EN:   components/erp/inventario/movimiento/Paso*.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

interface TarjetaOpcionProps {
  titulo: string;
  ayuda: string;
  ejemplo?: string;
  Icon?: LucideIcon;
  elegida: boolean;
  disabled?: boolean;
  onElegir: () => void;
}

export function TarjetaOpcion({ titulo, ayuda, ejemplo, Icon, elegida, disabled, onElegir }: TarjetaOpcionProps) {
  return (
    <button type="button" role="radio" aria-checked={elegida} disabled={disabled} onClick={onElegir}
      className={cn('flex min-h-11 items-start gap-3 rounded-tile p-4 text-left ring-1 transition disabled:opacity-40',
        elegida ? 'bg-fuerte text-fuerte-ink ring-fuerte dark:bg-primary-soft dark:text-dark dark:ring-2 dark:ring-primary' : 'bg-surface ring-line hover:ring-dark')}>
      {Icon && <Icon size={22} strokeWidth={1.9} className="mt-0.5 flex-none" aria-hidden />}
      <span className="min-w-0">
        <span className="block font-semibold">{titulo}</span>
        <span className={cn('block text-sm font-normal', elegida ? 'text-fuerte-ink/80 dark:text-muted' : 'text-muted')}>{ayuda}</span>
        {ejemplo && <span className={cn('mt-1 block text-xs font-normal italic', elegida ? 'text-fuerte-ink/70 dark:text-muted-soft' : 'text-muted-soft')}>Ej.: {ejemplo}</span>}
      </span>
    </button>
  );
}
