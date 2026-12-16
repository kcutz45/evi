/**
 * NavInferiorErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Navegación del ERP en celular y tablet: barra fija abajo
 *            con los 4 módulos de todos los días y «Más».
 *
 * POR QUÉ EXISTE: En el celular no cabe la barra lateral; «Más» abre
 *            el menú completo agrupado (HojaMasErp), igual que en PC.
 *
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu } from 'lucide-react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { cn } from '@/lib/cn';
import { hrefActivo } from './gruposNavErp';
import { HojaMasErp } from './HojaMasErp';
import { MODULOS, PANEL } from './navegacionErp';

const EN_BARRA_TODOS = [PANEL, ...MODULOS.filter((m) => m.enBarraInferior)];

const estiloBoton = (activo: boolean) =>
  cn('flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs transition-colors', activo ? 'font-medium text-dark' : 'font-normal text-muted');

export function NavInferiorErp() {
  const pathname = usePathname();
  const [masAbierto, setMasAbierto] = useState(false);
  const puede = useAccesoErp();
  const enBarra = EN_BARRA_TODOS.filter((m) => puede(m.href));
  const enUnoDeLaBarra = enBarra.some(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label="Módulos" className="border-t border-line bg-surface/95 backdrop-blur lg:hidden print:hidden">
      <div className="mx-auto flex w-full max-w-2xl">
        {enBarra.map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={isActive ? 'page' : undefined} className={estiloBoton(isActive)}>
              <Icon size={20} strokeWidth={isActive ? 2 : 1.65} aria-hidden />
              {label}
            </Link>
          );
        })}
        <button type="button" onClick={() => setMasAbierto(true)} aria-haspopup="dialog" aria-expanded={masAbierto}
          className={estiloBoton(!enUnoDeLaBarra)}>
          <Menu size={20} strokeWidth={enUnoDeLaBarra ? 1.65 : 2} aria-hidden />
          Más
        </button>
      </div>
      {masAbierto && <HojaMasErp activo={hrefActivo(pathname)} onCerrar={() => setMasAbierto(false)} />}
    </nav>
  );
}
