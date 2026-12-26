/**
 * EntradaExitosa.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla completa de bienvenida mientras se abre el sistema:
 *            la mascota, el nombre y una barra en movimiento.
 *
 * POR QUÉ EXISTE: Pedido del dueño (26-dic-2026): entre el acceso correcto
 *            y el Panel hay un momento en que parecía que nada pasaba.
 *
 * DEPENDE DE: MascotaEvi, OndasAcceso
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MascotaEvi } from './MascotaEvi';
import { OndasAcceso } from './OndasAcceso';

// Sin desvanecer: la página puede cambiar enseguida y no alcanzaría a verse.
// En el body: la hoja del acceso se anima y encerraría lo que es `fixed`.
export function EntradaExitosa({ nombre }: { nombre: string }) {
  // Al soltar el campo de la clave la mascota abre los ojos (y se cierra el teclado del celular).
  useEffect(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }, []);
  const [primero = ''] = nombre.trim().split(/\s+/);
  return createPortal(
    <div role="status" className="fixed inset-0 z-50 isolate grid place-items-center overflow-hidden bg-acceso px-6 text-white">
      <div className="absolute inset-0 -z-10"><OndasAcceso /></div>
      <div className="flex w-full max-w-xs flex-col items-center gap-6 text-center motion-safe:animate-asoma">
        <MascotaEvi className="w-52" />
        <div className="flex flex-col gap-1.5">
          <p className="text-balance break-words text-[28px] font-semibold leading-tight tracking-tight">Le damos la bienvenida{primero && `, ${primero}`}</p>
          <p className="text-sm text-white/80">Preparando su información…</p>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20" aria-hidden>
          <div className="h-full w-1/3 rounded-full bg-mint motion-safe:animate-recorre" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
