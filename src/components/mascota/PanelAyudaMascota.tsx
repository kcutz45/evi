/**
 * PanelAyudaMascota.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel limpio y minimalista con accesos rápidos de ayuda
 *            y soporte del sistema al hacer clic en la mascota.
 *
 * POR QUÉ EXISTE: Conecta la mascota con las herramientas reales que
 *            ya ofrece EVI (guía, recorrido, buscador, atajos y
 *            pendientes) respetando los permisos del rol actual.
 *
 * DEPENDE DE: hooks/{useAccesoErp,useBuscadorAbierto,useHojaAtajos,useRecorrido}.ts,
 *             lib/routes.ts, components/mascota/datosMascota.ts
 * USADO EN:   components/mascota/MascotaFlotante.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { BookOpen, ClipboardList, Keyboard, Route, Search, X, type LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useBuscadorAbierto } from '@/hooks/useBuscadorAbierto';
import { useHojaAtajos } from '@/hooks/useHojaAtajos';
import { useRecorrido } from '@/hooks/useRecorrido';
import { RUTA_GUIA, RUTA_PENDIENTES } from '@/lib/routes';
import { ID_PANEL_MASCOTA, TEXTOS_MASCOTA } from './datosMascota';

interface AccesoAyuda {
  id: string;
  titulo: string;
  descripcion: string;
  Icon: LucideIcon;
  atajo?: string;
  onClick: () => void;
}

function FilaAcceso({ acceso }: { acceso: AccesoAyuda }) {
  const { Icon } = acceso;
  return (
    <button
      type="button"
      onClick={acceso.onClick}
      className="flex min-h-11 w-full items-center gap-3 rounded-card px-2.5 py-2 text-left transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="grid size-9 flex-none place-items-center rounded-tile bg-primary-soft text-primary">
        <Icon size={17} strokeWidth={1.9} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-dark">{acceso.titulo}</span>
        <span className="block truncate text-xs text-muted">{acceso.descripcion}</span>
      </span>
      {acceso.atajo && (
        <kbd className="hidden flex-none rounded-md bg-track px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted ring-1 ring-line mouse:inline-flex">
          {acceso.atajo}
        </kbd>
      )}
    </button>
  );
}

function useAccesosAyuda(onCerrar: () => void): AccesoAyuda[] {
  const router = useRouter();
  const puede = useAccesoErp();
  const iniciarRecorrido = useRecorrido((s) => s.iniciar);
  const abrirBuscador = useBuscadorAbierto((s) => s.abrir);
  const abrirAtajos = useHojaAtajos((s) => s.abrir);
  const accesos: AccesoAyuda[] = [
    { id: 'guia', titulo: 'Guía de inicio', descripcion: 'Pasos y mapa de módulos', Icon: BookOpen, onClick: () => { onCerrar(); router.push(RUTA_GUIA); } },
    { id: 'recorrido', titulo: 'Recorrido guiado', descripcion: 'Conozca cada pantalla paso a paso', Icon: Route, onClick: () => { onCerrar(); iniciarRecorrido(); } },
    { id: 'buscar', titulo: 'Buscar en el sistema', descripcion: 'Acceso rápido a cualquier módulo', Icon: Search, atajo: 'Ctrl+K', onClick: () => { onCerrar(); abrirBuscador(); } },
    { id: 'atajos', titulo: 'Atajos de teclado', descripcion: 'Consulte las teclas rápidas', Icon: Keyboard, atajo: '?', onClick: () => { onCerrar(); abrirAtajos(); } },
  ];
  if (puede(RUTA_PENDIENTES)) {
    accesos.push({ id: 'pendientes', titulo: 'Pendientes por atender', descripcion: 'Revise avisos y tareas activas', Icon: ClipboardList, onClick: () => { onCerrar(); router.push(RUTA_PENDIENTES); } });
  }
  return accesos;
}

interface PanelAyudaMascotaProps {
  onCerrar: () => void;
}

export function PanelAyudaMascota({ onCerrar }: PanelAyudaMascotaProps) {
  const accesos = useAccesosAyuda(onCerrar);
  return (
    <section
      id={ID_PANEL_MASCOTA}
      role="dialog"
      aria-label={TEXTOS_MASCOTA.tituloPanel}
      className="pointer-events-auto mb-2.5 w-[min(19rem,calc(100vw-1.5rem))] origin-bottom-right rounded-sheet bg-surface p-3.5 shadow-float ring-1 ring-line motion-safe:animate-crece"
    >
      <header className="flex items-start gap-2 border-b border-line pb-2.5">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold tracking-tight text-dark">{TEXTOS_MASCOTA.tituloPanel}</h2>
          <p className="mt-0.5 text-xs text-muted">{TEXTOS_MASCOTA.subtituloPanel}</p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label={TEXTOS_MASCOTA.cerrarPanel}
          className="-mr-1 -mt-1 grid size-9 flex-none place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X size={16} aria-hidden />
        </button>
      </header>
      <div className="mt-2 flex flex-col gap-0.5">
        {accesos.map((acceso) => (
          <FilaAcceso key={acceso.id} acceso={acceso} />
        ))}
      </div>
      <p className="mt-2 hidden border-t border-line pt-2 text-center text-[11px] text-muted-soft mouse:block">
        {TEXTOS_MASCOTA.notaSoporte}
      </p>
    </section>
  );
}
