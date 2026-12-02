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
import { LogOut } from 'lucide-react';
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
  return (
    <aside className="hidden w-64 flex-none lg:block">
      <nav aria-label="Módulos" className="flex h-full flex-col gap-1 bg-carbon p-4 text-white">
        <p className="mb-3 px-2 text-lg font-black tracking-tight">EVI <span className="font-semibold opacity-50">ERP</span></p>
        <div className="mb-4">
          <SelectorEmpresa empresas={empresas} activa={activa} onElegir={onElegir} oscuro />
        </div>
        {[PANEL, ...MODULOS].map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={isActive ? 'page' : undefined}
              className={cn('flex h-10 items-center gap-3 rounded-tile px-3 text-sm font-bold transition-colors',
                isActive ? 'bg-white text-carbon' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
              <Icon size={18} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden /> {label}
            </Link>
          );
        })}
        <button type="button" onClick={onSalir}
          className="mt-auto flex h-10 items-center gap-3 rounded-tile px-3 text-sm font-bold text-white/60 hover:bg-white/10 hover:text-white">
          <LogOut size={18} aria-hidden /> Salir
        </button>
      </nav>
    </aside>
  );
}
