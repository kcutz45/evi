/**
 * SeccionErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bloque de formulario con ícono en pastilla de color, título
 *            y una línea que explica para qué se pide.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (Transom): los formularios largos
 *            se leen por secciones. Todos los asistentes del ERP la usan.
 *
 * USADO EN:   components/erp/productos/Paso*.tsx
 * ---------------------------------------------------------------
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tono = 'primary' | 'mint' | 'gold';

const TONOS: Record<Tono, string> = {
  primary: 'bg-primary-soft text-primary',
  mint: 'bg-mint-soft text-mint-dark',
  gold: 'bg-gold-soft text-gold-ink',
};

interface SeccionErpProps {
  Icon: LucideIcon;
  titulo: string;
  ayuda?: string;
  tono?: Tono;
  children: ReactNode;
  className?: string;
}

export function SeccionErp({ Icon, titulo, ayuda, tono = 'primary', children, className }: SeccionErpProps) {
  return (
    <section className={cn('flex flex-col gap-4', className)}>
      <header className="flex items-start gap-3">
        <span className={cn('grid h-9 w-9 flex-none place-items-center rounded-tile', TONOS[tono])}>
          <Icon size={18} strokeWidth={2} aria-hidden />
        </span>
        <div>
          <h2 className="font-extrabold leading-tight">{titulo}</h2>
          {ayuda && <p className="text-xs font-semibold text-muted">{ayuda}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
