/**
 * BarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Navegación de PC del ERP: barra negra a la izquierda con
 *            la empresa activa, los módulos agrupados con submenús y "Salir".
 *
 * POR QUÉ EXISTE: En PC caben todos los módulos a la vista. Visual
 *            básico (gris, blanco, negro): lo importante es ubicarse
 *            rápido, no la decoración. Se abre solo un grupo a la vez: el
 *            de la pantalla actual al llegar, o el que el usuario elija.
 *
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useBarraCompacta } from '@/hooks/useBarraCompacta';
import { cn } from '@/lib/cn';
import type { Empresa } from '@/types/erp';
import { AccionesBarraErp } from './AccionesBarraErp';
import { EntradaBarraErp } from './EntradaBarraErp';
import { grupoDeRuta, gruposVisibles, hrefActivo } from './gruposNavErp';
import { BotonTemaErp } from './BotonTemaErp';
import { SelectorEmpresa } from './SelectorEmpresa';

interface BarraErpProps {
  empresas: Empresa[];
  activa: Empresa | null;
  onElegir: (empresaId: string) => void;
  onSalir: () => void;
}

// Al cambiar de pantalla (por un enlace del panel, por ejemplo), se abre su grupo.
function useGrupoAbierto(pathname: string) {
  const estado = useState<string | undefined>(() => grupoDeRuta(pathname));
  const [, setAbierto] = estado;
  useEffect(() => {
    const grupo = grupoDeRuta(pathname);
    if (grupo) setAbierto(grupo);
  }, [pathname, setAbierto]);
  return estado;
}

export function BarraErp({ empresas, activa, onElegir, onSalir }: BarraErpProps) {
  const pathname = usePathname();
  const { compacta, alternar } = useBarraCompacta();
  const [abierto, setAbierto] = useGrupoAbierto(pathname);
  const activo = hrefActivo(pathname);
  const grupos = gruposVisibles(useAccesoErp());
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
        <AccionesBarraErp compacta={compacta} />
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
          {grupos.map((entrada) => (
            <EntradaBarraErp key={entrada.id} entrada={entrada} activo={activo} compacta={compacta} abierto={abierto === entrada.id}
              onAlternar={() => setAbierto((actual) => (actual === entrada.id ? undefined : entrada.id))} />
          ))}
        </div>
        <div className="mt-2 flex flex-col gap-1 border-t border-white/10 pt-2">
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
