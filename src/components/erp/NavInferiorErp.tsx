/**
 * NavInferiorErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra flotante tipo píldora en celular y tablet con los
 *            accesos diarios (máximo 4 + «Más»); solo iconos, con el
 *            activo dentro de un círculo violeta primary.
 *
 * POR QUÉ EXISTE: Punto 87b de docs/ANTIGRAVITY_TAREAS.md (referencia
 *            referencia-menu-movil.webp): la barra con texto se veía
 *            apretada. El resto vive en HojaMasErp («Más»).
 *
 * DEPENDE DE: components/erp/HojaMasErp.tsx, components/erp/navegacionErp.ts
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

const EN_BARRA_TODOS = [PANEL, ...MODULOS.filter((m) => m.enBarraInferior)].slice(0, 4);

const estiloBoton = (activo: boolean) => cn(
  'grid size-11 flex-none place-items-center rounded-full motion-safe:transition-all motion-safe:duration-150 motion-safe:active:scale-95',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
  activo ? 'bg-primary text-white shadow-card' : 'text-white/70 hover:bg-white/10 hover:text-white',
);

export function NavInferiorErp() {
  const pathname = usePathname();
  const [masAbierto, setMasAbierto] = useState(false);
  const puede = useAccesoErp();
  const enBarra = EN_BARRA_TODOS.filter((m) => puede(m.href));
  const enUnoDeLaBarra = enBarra.some(({ href }) => pathname === href || pathname.startsWith(`${href}/`));

  return (
    <nav aria-label="Módulos" className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:hidden print:hidden">
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-carbon/95 p-1.5 shadow-float ring-1 ring-white/10 backdrop-blur">
        {enBarra.map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-label={label} title={label} aria-current={isActive ? 'page' : undefined}
              className={estiloBoton(isActive)}>
              <Icon size={20} strokeWidth={isActive ? 2.2 : 1.75} aria-hidden />
            </Link>
          );
        })}
        <button type="button" onClick={() => setMasAbierto(true)} aria-label="Más módulos" title="Más"
          aria-haspopup="dialog" aria-expanded={masAbierto} className={estiloBoton(!enUnoDeLaBarra)}>
          <Menu size={20} strokeWidth={enUnoDeLaBarra ? 1.75 : 2.2} aria-hidden />
        </button>
      </div>
      {masAbierto && <HojaMasErp activo={hrefActivo(pathname)} onCerrar={() => setMasAbierto(false)} />}
    </nav>
  );
}
