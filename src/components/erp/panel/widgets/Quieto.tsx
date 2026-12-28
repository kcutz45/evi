/**
 * Quieto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Muestra un widget sin que responda a toques ni al teclado.
 *
 * POR QUÉ EXISTE: Al ajustar o en la vista previa, tocarlo es para acomodar, no para
 *            entrar.
 *
 * DEPENDE DE: React
 * USADO EN:   CuadriculaWidgets.tsx, AgregarWidgets.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function Quieto({ activo, children }: { activo: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.toggleAttribute('inert', activo); }, [activo]);
  return <div ref={ref} className="min-h-0 min-w-0 flex-1">{children}</div>;
}
