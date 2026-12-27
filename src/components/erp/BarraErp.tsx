/**
 * BarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Navegación de PC del ERP: barra lateral adaptable al tema
 *            (claro/oscuro) fiel a referencia-barra-lateral.png, con
 *            empresa activa, buscador, grupos con árbol curvo y usuario.
 *
 * POR QUÉ EXISTE: Reemplaza la barra negra fija para que solo la
 *            pantalla activa flote como píldora elevada (`bg-surface`) y
 *            no haya botones aplastados. Respeta el orden de gruposNavErp.
 *
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EyeOff, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useBarraCompacta } from '@/hooks/useBarraCompacta';
import { useCerrarAfuera } from '@/hooks/useCerrarAfuera';
import { cn } from '@/lib/cn';
import type { Empresa } from '@/types/erp';
import { AccionesBarraErp } from './AccionesBarraErp';
import { EntradaBarraErp } from './EntradaBarraErp';
import { grupoDeRuta, gruposVisibles, hrefActivo } from './gruposNavErp';
import { PanelGrupoErp } from './PanelGrupoErp';
import { BotonTemaErp } from './BotonTemaErp';
import { SelectorEmpresa } from './SelectorEmpresa';

interface BarraErpProps {
  empresas: Empresa[];
  activa: Empresa | null;
  usuarioNombre?: string;
  usuarioDetalle?: string;
  contadores?: Record<string, number>;
  onElegir: (empresaId: string) => void;
  onSalir: () => void;
}

function useGrupoAbierto(pathname: string) {
  const estado = useState<string | undefined>(() => grupoDeRuta(pathname));
  const [, setAbierto] = estado;
  useEffect(() => {
    const grupo = grupoDeRuta(pathname);
    if (grupo) setAbierto(grupo);
  }, [pathname, setAbierto]);
  return estado;
}

function FichaUsuario({ nombre, detalle, compacta }: { nombre: string; detalle: string; compacta: boolean }) {
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?';
  return (
    <div title={compacta ? `${nombre} · ${detalle}` : undefined}
      className={cn('mb-1.5 flex flex-none items-center gap-2.5 rounded-tile bg-surface px-2.5 py-2 ring-1 ring-line', compacta && 'justify-center px-0')}>
      <span className="grid size-8 flex-none place-items-center rounded-full bg-primary text-xs font-semibold text-white" aria-hidden>{inicial}</span>
      {!compacta && (
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-dark">{nombre}</span>
          <span className="block truncate text-xs text-muted">{detalle}</span>
        </span>
      )}
    </div>
  );
}

const BOTON = 'grid size-8 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

// Achicar deja los íconos; esconder la quita del todo y pasa a la barra flotante.
function Encabezado({ compacta, onAlternar, onEsconder }: { compacta: boolean; onAlternar: () => void; onEsconder: () => void }) {
  const texto = compacta ? 'Agrandar la barra' : 'Achicar la barra';
  const Icono = compacta ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className={cn('mb-3 flex flex-none items-center', compacta ? 'flex-col gap-1' : 'justify-between pl-2')}>
      {!compacta && <p className="mr-auto text-base font-semibold tracking-tight text-dark">EVI <span className="font-normal text-muted">ERP</span></p>}
      <button type="button" onClick={onAlternar} aria-label={texto} title={texto} className={BOTON}><Icono size={17} strokeWidth={1.75} aria-hidden /></button>
      <button type="button" onClick={onEsconder} aria-label="Esconder la barra" title="Esconder la barra" className={BOTON}><EyeOff size={17} strokeWidth={1.75} aria-hidden /></button>
    </div>
  );
}

export function BarraErp({ empresas, activa, usuarioNombre, usuarioDetalle, contadores, onElegir, onSalir }: BarraErpProps) {
  const pathname = usePathname();
  const { compacta, oculta, alternar, esconder } = useBarraCompacta();
  // Achicada: el módulo abierto en la segunda barra.
  const [flotante, setFlotante] = useState<string | null>(null);
  const zona = useCerrarAfuera(flotante !== null, () => setFlotante(null));
  const [abierto, setAbierto] = useGrupoAbierto(pathname);
  const activo = hrefActivo(pathname);
  const grupos = gruposVisibles(useAccesoErp());
  const enPanel = compacta ? grupos.find((g) => g.id === flotante) : undefined;
  if (oculta) return null;
  return (
    <aside ref={zona} className={cn('relative hidden flex-none transition-[width] duration-200 lg:block print:hidden', compacta ? 'w-[4.5rem]' : 'w-60')}>
      <nav aria-label="Módulos" className={cn('flex h-full flex-col gap-1 overflow-hidden border-r border-line bg-light text-dark', compacta ? 'p-3' : 'p-3.5')}>
        <Encabezado compacta={compacta} onAlternar={() => { setFlotante(null); alternar(); }} onEsconder={() => esconder(true)} />
        {!compacta && <div className="mb-3 flex-none"><SelectorEmpresa empresas={empresas} activa={activa} onElegir={onElegir} /></div>}
        <AccionesBarraErp compacta={compacta} />
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
          {grupos.map((entrada) => (
            <EntradaBarraErp key={entrada.id} entrada={entrada} activo={activo} compacta={compacta} abierto={(compacta ? flotante : abierto) === entrada.id}
              contadores={contadores} onAlternar={() => (compacta ? setFlotante((x) => (x === entrada.id ? null : entrada.id)) : setAbierto((x) => (x === entrada.id ? undefined : entrada.id)))} />
          ))}
        </div>
        <div className="mt-2 flex flex-none flex-col gap-1 border-t border-line pt-2">
          {usuarioNombre && <FichaUsuario nombre={usuarioNombre} detalle={usuarioDetalle ?? ''} compacta={compacta} />}
          <BotonTemaErp compacto={compacta} barra />
          <button type="button" onClick={onSalir} aria-label={compacta ? 'Salir' : undefined} title={compacta ? 'Salir' : undefined}
            className={cn('flex min-h-11 flex-none items-center gap-2.5 rounded-tile text-sm font-medium text-muted transition-colors hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:min-h-9', compacta ? 'justify-center' : 'px-3')}>
            <LogOut size={17} strokeWidth={1.65} aria-hidden /> {!compacta && 'Salir'}
          </button>
        </div>
      </nav>
      {enPanel && <PanelGrupoErp grupo={enPanel} activo={activo} onCerrar={() => setFlotante(null)} />}
    </aside>
  );
}
