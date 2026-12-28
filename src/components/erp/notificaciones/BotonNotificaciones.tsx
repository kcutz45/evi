/**
 * BotonNotificaciones.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La campana con cuántos avisos hay. Se mueve cuando llega uno nuevo.
 *
 * POR QUÉ EXISTE: Va siempre arriba: en teléfono, en el encabezado de todas
 *            las pantallas; en computadora, en el Dashboard.
 *
 * DEPENDE DE: hooks/useNotificaciones.ts
 * USADO EN:   components/erp/MarcoErp.tsx, components/erp/PanelInicio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Bell } from 'lucide-react';
import { useNotificaciones } from '@/hooks/useNotificaciones';
import { cn } from '@/lib/cn';

export function BotonNotificaciones({ className }: { className?: string }) {
  const { avisos, llegadas, abierta, abrir } = useNotificaciones();
  const total = avisos?.grupos.reduce((n, g) => n + g.avisos.length, 0) ?? 0;
  return (
    <button type="button" onClick={abrir} aria-haspopup="dialog" aria-expanded={abierta} title="Notificaciones"
      aria-label={total === 0 ? 'Notificaciones: ninguna' : `Notificaciones: ${total}`}
      className={cn('relative grid size-11 flex-none place-items-center rounded-tile bg-surface text-dark ring-1 ring-line hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-9', className)}>
      {/* La clave nueva vuelve a empezar el movimiento. */}
      <Bell key={llegadas} size={17} className={cn(total > 0 && 'motion-safe:animate-campana')} aria-hidden />
      {total > 0 && <span className="tabular absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-black">{total}</span>}
    </button>
  );
}
