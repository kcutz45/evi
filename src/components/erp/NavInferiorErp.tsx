/**
 * NavInferiorErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Navegación del ERP en celular y tablet: barra fija abajo
 *            con los 4 módulos de todos los días.
 *
 * POR QUÉ EXISTE: En el celular no cabe la barra lateral; el resto de
 *            módulos se abre desde las tarjetas del Panel.
 *
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { MODULOS, PANEL } from './navegacionErp';

const EN_BARRA = [PANEL, ...MODULOS.filter((m) => m.enBarraInferior)];

export function NavInferiorErp() {
  const pathname = usePathname();
  return (
    <nav aria-label="Módulos" className="flex border-t border-line bg-surface/95 backdrop-blur lg:hidden print:hidden">
      {EN_BARRA.map(({ href, label, Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={isActive ? 'page' : undefined}
            className={cn('flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs transition-colors',
              isActive ? 'font-medium text-dark' : 'font-normal text-muted')}>
            <Icon size={20} strokeWidth={isActive ? 2 : 1.65} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
