/**
 * MarcoErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco de toda pantalla del ERP: barra lateral (PC),
 *            encabezado con la empresa y barra de abajo (celular), y
 *            los estados de carga, error y "sin empresas".
 *
 * POR QUÉ EXISTE: Ninguna pantalla del ERP tiene sentido sin una
 *            empresa activa. El marco resuelve eso una vez: el módulo
 *            recibe la empresa ya elegida y solo se ocupa de lo suyo.
 *
 * DEPENDE DE: components/erp/ProveedorEmpresa.tsx, hooks/useAuth.ts
 * USADO EN:   app/(erp)/layout.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { LogOut, Search } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAtajoBuscador, useBuscadorAbierto } from '@/hooks/useBuscadorAbierto';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useAtajoHojaAtajos, useHojaAtajos } from '@/hooks/useHojaAtajos';
import { useBarraCompacta, useBarraFlotante } from '@/hooks/useBarraCompacta';
import { useVigilarNotificaciones } from '@/hooks/useNotificaciones';
import { useSalida } from '@/hooks/useSalida';
import { cn } from '@/lib/cn';
import { atajosPara } from '@/lib/atajosErp';
import { PASOS_ARRANQUE } from '@/lib/pasosArranque';
import { esCorreoDePersonal } from '@/lib/personal';
import { RUTA_PRACTICA } from '@/lib/routes';
import { Despedida } from '@/components/auth/Despedida';
import { BarraErp } from './BarraErp';
import { BotonTemaErp } from './BotonTemaErp';
import { BuscadorErp } from './BuscadorErp';
import { BotonConfiguracion } from './configuracion/BotonConfiguracion';
import { EstadoErp } from './EstadoErp';
import { PasoEnPantalla } from './guia/PasoEnPantalla';
import { HojaAtajos } from './HojaAtajos';
import { BarraJornada } from './jornada/BarraJornada';
import { NavInferiorErp } from './NavInferiorErp';
import { BotonNotificaciones } from './notificaciones/BotonNotificaciones';
import { HojaNotificaciones } from './notificaciones/HojaNotificaciones';
import { NuevaEmpresaForm } from './NuevaEmpresaForm';
import { ProveedorEmpresa, useEmpresaActual } from './ProveedorEmpresa';
import { RecorridoErp } from './recorrido/RecorridoErp';
import { RegistrarEmpresa } from './RegistrarEmpresa';
import { SelectorEmpresa } from './SelectorEmpresa';

// Teléfono y tableta: empresa, buscador y campana, en todas las pantallas.
function EncabezadoMovil({ onSalir }: { onSalir: () => void }) {
  const { empresas, activa, elegir } = useEmpresaActual();
  const abrirBuscador = useBuscadorAbierto((s) => s.abrir);
  if (!activa) return null;
  return (
    <div className="mb-3 flex items-center gap-2 lg:hidden [@media(max-height:480px)]:mb-2 print:hidden">
      <div className="min-w-0 flex-1"><SelectorEmpresa empresas={empresas} activa={activa} onElegir={elegir} /></div>
      <BotonConfiguracion />
      <button type="button" onClick={abrirBuscador} aria-label="Buscar o crear" title="Buscar o crear"
        className="grid h-11 w-11 flex-none place-items-center rounded-tile bg-surface text-muted ring-1 ring-line hover:text-dark">
        <Search size={16} aria-hidden />
      </button>
      <BotonNotificaciones />
      {/* En teléfono no caben: van en el menú «+» (HojaMasErp). */}
      <div className="hidden sm:block"><BotonTemaErp /></div>
      <button type="button" onClick={onSalir} aria-label="Salir" title="Salir"
        className="hidden h-11 w-11 flex-none place-items-center rounded-tile bg-surface text-muted ring-1 ring-line hover:text-dark sm:grid">
        <LogOut size={16} aria-hidden />
      </button>
    </div>
  );
}

function Contenido({ children, onSalir }: { children: ReactNode; onSalir: () => void }) {
  const { activa, esDueno, esDuenoGeneral, isLoading, error, crear, registrar } = useEmpresaActual();
  const { usuario } = useAuth();
  const router = useRouter();
  const atajos = useHojaAtajos();
  const puedeEntrar = useAccesoErp();
  const pathname = usePathname();
  // Los pasos de arranque son de quien configura la empresa, no del cajero.
  const configura = esDueno || Boolean(activa?.roles.includes('gerente'));
  useVigilarNotificaciones(activa?.id ?? null, configura);

  if (isLoading) return <EstadoErp tipo="cargando" />;
  if (error) return <EstadoErp tipo="error" mensaje={error} />;
  if (!activa && esDuenoGeneral) return <NuevaEmpresaForm onCrear={crear} primera />;
  if (!activa && usuario?.email && !esCorreoDePersonal(usuario.email)) {
    return <RegistrarEmpresa correo={usuario.email} onSalir={onSalir}
      onRegistrar={async (nombre, rubro) => { await registrar(nombre, rubro); router.push(RUTA_PRACTICA); }} />;
  }
  if (!activa) return <EstadoErp tipo="sin-empresa" />;
  const conPasos = configura && PASOS_ARRANQUE.some((p) => p.href === pathname || p.otra?.href === pathname);

  return (
    <>
      <EncabezadoMovil onSalir={onSalir} />
      <BarraJornada companyId={activa.id} />
      {conPasos && <PasoEnPantalla key={pathname} companyId={activa.id} href={pathname} />}
      {children}
      {usuario && <RecorridoErp userId={usuario.id} ofrecer={!configura} />}
      <HojaNotificaciones />
      <BuscadorErp companyId={activa.id} />
      {atajos.abierta && <HojaAtajos grupos={atajosPara(puedeEntrar)} onCerrar={atajos.cerrar} />}
    </>
  );
}

function rolVisible(esDueno: boolean, roles: string[] | undefined, correo: string | undefined): string {
  if (esDueno) return 'Dueño';
  const primero = roles?.[0];
  if (primero) return primero.charAt(0).toUpperCase() + primero.slice(1);
  return correo ?? 'Equipo';
}

// El espacio de abajo: el que ocupa la barra flotante, o casi nada si está escondida.
function usePieLibre(pathname: string): string {
  const { oculta } = useBarraCompacta();
  const { visible } = useBarraFlotante(pathname);
  if (!visible) return 'pb-9';
  return oculta ? 'pb-24 lg:pb-24' : 'pb-24';
}

function Marco({ children }: { children: ReactNode }) {
  const { empresas, activa, esDueno, elegir } = useEmpresaActual();
  const { usuario, perfil, cerrarSesion } = useAuth();
  useAtajoBuscador();
  useAtajoHojaAtajos();
  // <main> es quien hace scroll: al cambiar de pantalla, vuelve arriba.
  const principal = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    principal.current?.scrollTo({ top: 0 });
  }, [pathname]);
  const pie = usePieLibre(pathname);
  const { despide, salir } = useSalida(cerrarSesion);
  const nombre = perfil?.fullName || usuario?.email?.split('@')[0] || 'Usuario';
  const detalle = rolVisible(esDueno, activa?.roles, usuario?.email);

  return (
    <div className="flex h-dvh overflow-hidden bg-light print:h-auto print:overflow-visible print:bg-white">
      <BarraErp empresas={empresas} activa={activa} usuarioNombre={nombre} usuarioDetalle={detalle} onElegir={elegir} onSalir={() => void salir(perfil?.fullName ?? '')} />
      <div className="flex min-w-0 flex-1 flex-col">
        <main ref={principal} className={cn('flex-1 overflow-y-auto overscroll-contain px-3 pt-3 md:px-5 md:pt-5 lg:px-6 lg:py-6 xl:px-8 [@media(max-height:480px)]:pt-2 print:overflow-visible print:p-0', pie)}>
          <div className="mx-auto w-full max-w-screen-2xl">
            <Contenido onSalir={() => void salir(perfil?.fullName ?? '')}>{children}</Contenido>
          </div>
        </main>
        <NavInferiorErp onSalir={() => void salir(perfil?.fullName ?? '')} />
      </div>
      {despide !== null && <Despedida nombre={despide} />}
    </div>
  );
}

export function MarcoErp({ children }: { children: ReactNode }) {
  return (
    <ProveedorEmpresa>
      <Marco>{children}</Marco>
    </ProveedorEmpresa>
  );
}
