/**
 * PantallaMascota.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla completa con la mascota, un saludo y la barra en movimiento.
 *
 * POR QUÉ EXISTE: La bienvenida y la despedida son la misma pantalla con otro texto.
 *
 * DEPENDE DE: components/mascota/Gatita.tsx, OndasAcceso
 * USADO EN:   components/auth/EntradaExitosa.tsx, components/auth/Despedida.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Gatita } from '@/components/mascota/Gatita';
import { OndasAcceso } from './OndasAcceso';

// Sin desvanecer: la página puede cambiar enseguida y no alcanzaría a verse.
// En el body: un contenedor animado encerraría lo que es `fixed`.
export function PantallaMascota({ titulo, detalle, dormida }: { titulo: string; detalle: string; dormida?: boolean }) {
  // Al soltar el campo de la clave se cierra el teclado del celular.
  useEffect(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }, []);
  return createPortal(
    <div role="status" className="fixed inset-0 z-50 isolate grid place-items-center overflow-hidden bg-acceso px-6 text-white">
      <div className="absolute inset-0 -z-10"><OndasAcceso /></div>
      <div className="flex w-full max-w-xs flex-col items-center gap-6 text-center motion-safe:animate-asoma">
        <Gatita pose={dormida ? 'siesta' : 'saludo'} prioridad className="h-48 w-auto object-bottom" />
        <div className="flex flex-col gap-1.5">
          <p className="text-balance break-words text-[28px] font-semibold leading-tight tracking-tight">{titulo}</p>
          <p className="text-sm text-white/80">{detalle}</p>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20" aria-hidden>
          <div className="h-full w-1/3 rounded-full bg-mint motion-safe:animate-recorre" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
