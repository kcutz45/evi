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
import { BotonTemaErp } from './BotonTemaErp';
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
    <aside className={cn('hidden flex-none transition-[width] duration-200 lg:block print:hidden', compacta ? 'w-[4.5rem]' : 'w-60')}>
      <nav aria-label="Módulos" className={cn('flex h-full flex-col gap-1 overflow-hidden border-r border-white/10 bg-carbon text-white', compacta ? 'p-3' : 'p-3.5')}>
        <div className={cn('mb-3 flex items-center', compacta ? 'justify-center' : 'justify-between pl-2')}>
          {!compacta && <p className="text-base font-semibold tracking-tight">EVI <span className="font-normal text-white/45">ERP</span></p>}
          <button type="button" onClick={alternar} aria-label={compacta ? 'Agrandar la barra' : 'Achicar la barra'} title={compacta ? 'Agrandar la barra' : 'Achicar la barra'}
            className="grid h-8 w-8 place-items-center rounded-tile text-white/55 transition-colors hover:bg-white/10 hover:text-white">
            {compacta ? <PanelLeftOpen size={17} strokeWidth={1.75} aria-hidden /> : <PanelLeftClose size={17} strokeWidth={1.75} aria-hidden />}
          </button>
        </div>
        {!compacta && (
          <div className="mb-3">
            <SelectorEmpresa empresas={empresas} activa={activa} onElegir={onElegir} oscuro />
          </div>
        )}
        {[PANEL, ...MODULOS].map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={isActive ? 'page' : undefined} aria-label={compacta ? label : undefined} title={compacta ? label : undefined}
              className={cn('flex h-9 items-center gap-2.5 rounded-tile text-sm transition-colors', compacta ? 'justify-center' : 'px-3',
                isActive ? 'bg-white/[0.12] font-medium text-white' : 'font-normal text-white/60 hover:bg-white/[0.06] hover:text-white')}>
              <Icon size={17} strokeWidth={isActive ? 2 : 1.65} aria-hidden /> {!compacta && label}
            </Link>
          );
        })}
        <div className="mt-auto flex flex-col gap-1">
          <BotonTemaErp compacto={compacta} oscuro />
          <button type="button" onClick={onSalir} aria-label={compacta ? 'Salir' : undefined} title={compacta ? 'Salir' : undefined}
            className={cn('flex min-h-11 items-center gap-2.5 rounded-tile text-sm font-normal text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white lg:h-10 lg:min-h-10', compacta ? 'justify-center' : 'px-3')}>
            <LogOut size={17} strokeWidth={1.65} aria-hidden /> {!compacta && 'Salir'}
          </button>
        </div>
      </nav>
    </aside>
  );
}
