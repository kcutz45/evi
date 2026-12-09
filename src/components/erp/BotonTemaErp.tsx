/**
 * BotonTemaErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón discreto en BarraErp (PC) y cabecera móvil (MarcoErp)
 *            para abrir MenuTema (Claro / Oscuro / Horario) dentro del
 *            ERP sin volver al panel personal.
 *
 * POR QUÉ EXISTE: Punto 18: MenuTema solo estaba en UserMenu (/inicio),
 *            así que quien trabaja en el ERP no podía cambiar a modo
 *            oscuro desde ahí.
 *
 * DEPENDE DE: components/layout/MenuTema.tsx, hooks/useTema.ts,
 *             hooks/useTeclaEsc.ts
 * USADO EN:   components/erp/BarraErp.tsx, components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MenuTema } from '@/components/layout/MenuTema';
import { useTeclaEsc } from '@/hooks/useTeclaEsc';
import { useTema } from '@/hooks/useTema';
import { cn } from '@/lib/cn';

interface BotonTemaErpProps {
  compacto?: boolean;
  oscuro?: boolean;
}

export function BotonTemaErp({ compacto = false, oscuro = false }: BotonTemaErpProps) {
  const [abierto, setAbierto] = useState(false);
  const { oscuroAhora } = useTema();
  const cajaRef = useRef<HTMLDivElement>(null);
  useTeclaEsc(() => setAbierto(false), abierto);

  useEffect(() => {
    if (!abierto) return;
    const alClick = (e: MouseEvent) => {
      if (!cajaRef.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', alClick);
    return () => document.removeEventListener('mousedown', alClick);
  }, [abierto]);

  const Icono = oscuroAhora ? Moon : Sun;
  return (
    <div ref={cajaRef} className={cn('relative', oscuro ? 'w-full' : 'flex-none')}>
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-haspopup="dialog"
        aria-label={oscuro && !compacto ? undefined : 'Cambiar apariencia'} title="Cambiar apariencia"
        className={oscuro
          ? cn('flex min-h-11 w-full items-center gap-2.5 rounded-tile text-sm font-normal text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white lg:h-10 lg:min-h-10',
            compacto ? 'justify-center' : 'px-3')
          : 'grid h-11 w-11 place-items-center rounded-tile bg-surface text-muted ring-1 ring-line transition-colors hover:text-dark'}>
        <Icono size={17} strokeWidth={1.65} aria-hidden />
        {oscuro && !compacto && <span>Tema</span>}
      </button>
      {abierto && (
        <div role="dialog" aria-label="Apariencia"
          className={cn(
            'rounded-card bg-surface text-dark shadow-float ring-1 ring-line [&>*:last-child]:border-b-0',
            oscuro ? (compacto ? 'fixed bottom-14 left-20 z-50 w-56' : 'fixed bottom-28 left-2 z-50 w-56') : 'absolute right-0 top-full z-40 mt-2 w-64',
          )}>
          <MenuTema />
        </div>
      )}
    </div>
  );
}
