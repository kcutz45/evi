/**
 * BarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Navegación de PC del ERP: barra negra a la izquierda con
 *            la empresa activa, los módulos y "Salir".
 *
 * POR QUÉ EXISTE: En PC caben todos los módulos a la vista. Visual
 *            básico (gris, blanco, negro): lo importante es ubicarse
 *            rápido, no la decoración.
 *
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useBarraCompacta } from '@/hooks/useBarraCompacta';
import { cn } from '@/lib/cn';
import type { Empresa } from '@/types/erp';
import { MODULOS, PANEL } from './navegacionErp';
import { SelectorEmpresa } from './SelectorEmpresa';

interface BarraErpProps {
  empresas: Empresa[];
  activa: Empresa | null;
  onElegir: (empresaId: string) => void;
  onSalir: () => void;
}

export function BarraErp({ empresas, activa, onElegir, onSalir }: BarraErpProps) {
  const pathname = usePathname();
  const { compacta, alternar } = useBarraCompacta();
  return (
    <aside className={cn('hidden flex-none transition-[width] duration-200 lg:block', compacta ? 'w-[4.5rem]' : 'w-64')}>
      <nav aria-label="Módulos" className={cn('flex h-full flex-col gap-1 overflow-hidden bg-carbon text-white', compacta ? 'p-3' : 'p-4')}>
        <div className={cn('mb-3 flex items-center', compacta ? 'justify-center' : 'justify-between pl-2')}>
          {!compacta && <p className="text-lg font-black tracking-tight">EVI <span className="font-semibold opacity-50">ERP</span></p>}
          <button type="button" onClick={alternar} aria-label={compacta ? 'Agrandar la barra' : 'Achicar la barra'} title={compacta ? 'Agrandar la barra' : 'Achicar la barra'}
            className="grid h-9 w-9 place-items-center rounded-tile text-white/60 hover:bg-white/10 hover:text-white">
            {compacta ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
          </button>
        </div>
        {!compacta && (
          <div className="mb-4">
            <SelectorEmpresa empresas={empresas} activa={activa} onElegir={onElegir} oscuro />
          </div>
        )}
        {[PANEL, ...MODULOS].map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={isActive ? 'page' : undefined} aria-label={compacta ? label : undefined} title={compacta ? label : undefined}
              className={cn('flex h-10 items-center gap-3 rounded-tile text-sm font-bold transition-colors', compacta ? 'justify-center' : 'px-3',
                isActive ? 'bg-white text-carbon' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
              <Icon size={18} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden /> {!compacta && label}
            </Link>
          );
        })}
        <button type="button" onClick={onSalir} aria-label={compacta ? 'Salir' : undefined} title={compacta ? 'Salir' : undefined}
          className={cn('mt-auto flex h-10 items-center gap-3 rounded-tile text-sm font-bold text-white/60 hover:bg-white/10 hover:text-white', compacta ? 'justify-center' : 'px-3')}>
          <LogOut size={18} aria-hidden /> {!compacta && 'Salir'}
        </button>
      </nav>
    </aside>
  );
}
