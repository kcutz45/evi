/**
 * MascotaFlotante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Mascota virtual flotante en la esquina inferior derecha
 *            con animación de calma, saludo en hover y panel de ayuda.
 *
 * POR QUÉ EXISTE: Acompaña las operaciones diarias del ERP de forma
 *            serena y discreta (≤ 75 px en móvil) sin bloquear botones
 *            ni chocar con el recorrido guiado o las hojas modales.
 *
 * DEPENDE DE: hooks/{useCerrarAfuera,useRecorrido}.ts, lib/cn.ts,
 *             components/mascota/{AvatarMascota,GloboMascota,PanelAyudaMascota,datosMascota}.tsx
 * USADO EN:   components/erp/MarcoErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useCerrarAfuera } from '@/hooks/useCerrarAfuera';
import { useRecorrido } from '@/hooks/useRecorrido';
import { cn } from '@/lib/cn';
import { RUTA_VENDER } from '@/lib/routes';
import { AvatarMascota } from './AvatarMascota';
import { ID_PANEL_MASCOTA, TEXTOS_MASCOTA, type EstadoMascota } from './datosMascota';
import { GloboMascota } from './GloboMascota';
import { PanelAyudaMascota } from './PanelAyudaMascota';

export function MascotaFlotante() {
  const pathname = usePathname();
  const enRecorrido = useRecorrido((s) => s.paso !== null);
  const [abierto, setAbierto] = useState(false);
  const [encima, setEncima] = useState(false);
  const cerrar = useCallback(() => setAbierto(false), []);
  const zona = useCerrarAfuera(abierto, cerrar);

  useEffect(() => { setAbierto(false); }, [pathname]);
  // En /vender esa esquina es del botón Cobrar: nada puede quedar encima.
  if (enRecorrido || pathname === RUTA_VENDER) return null;

  const estado: EstadoMascota = abierto ? 'guia' : encima ? 'saludo' : 'reposo';
  return (
    <div ref={zona} className={cn('pointer-events-none fixed bottom-[76px] right-2.5 flex flex-col items-end lg:bottom-5 lg:right-5 [@media(max-height:480px)]:hidden print:hidden', abierto ? 'z-40' : 'z-30')}>
      {abierto && <PanelAyudaMascota onCerrar={cerrar} />}
      <div className="relative">
        <GloboMascota visible={encima && !abierto} />
        <button
          type="button"
          aria-expanded={abierto}
          aria-controls={ID_PANEL_MASCOTA}
          aria-label={abierto ? TEXTOS_MASCOTA.cerrar : TEXTOS_MASCOTA.abrir}
          onMouseEnter={() => setEncima(true)}
          onMouseLeave={() => setEncima(false)}
          onFocus={() => setEncima(true)}
          onBlur={() => setEncima(false)}
          onClick={() => setAbierto((v) => !v)}
          className="pointer-events-auto relative size-[64px] max-h-[75px] max-w-[75px] cursor-pointer rounded-full transition-transform duration-200 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-light sm:size-[72px] lg:size-24 lg:max-h-none lg:max-w-none"
        >
          <AvatarMascota estado={estado} />
        </button>
      </div>
    </div>
  );
}
