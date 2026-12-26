/**
 * MarcoCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco de una cuenta conocida: iniciales, nombre y los botones
 *            para usar otra cuenta o quitarla del dispositivo.
 *
 * POR QUÉ EXISTE: Entrar con PIN y entrar con contraseña muestran lo mismo
 *            alrededor; solo cambia lo que se pide en medio.
 *
 * DEPENDE DE: lib/cuentasDispositivo.ts
 * USADO EN:   EntrarConPin.tsx, EntrarConContrasena.tsx
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { iniciales, usuarioVisible, type CuentaDispositivo } from '@/lib/cuentasDispositivo';
import { AuthHeading } from './AuthHeading';

// Entró: recuerda la cuenta, da la bienvenida y abre el destino (LoginPantalla).
export type AlEntrar = (cuenta: CuentaDispositivo, destino: string) => void;

export interface EntrarConocidaProps {
  cuenta: CuentaDispositivo;
  onEntro: AlEntrar;
  onOtra: () => void;
  onOlvidar: () => void;
}

const ENLACE = 'min-h-11 rounded-tile px-3 text-sm font-semibold text-muted transition-colors hover:text-dark disabled:opacity-40';

export function MarcoCuenta({ cuenta, subtitulo, procesando, onOtra, onOlvidar, children }: Omit<EntrarConocidaProps, 'onEntro'> & { subtitulo: string; procesando: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3">
        <span className="relative">
          <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-deep text-xl font-semibold text-white" aria-hidden>{iniciales(cuenta.nombre)}</span>
          {/* Aro que gira alrededor mientras se verifica. */}
          <span className={cn('absolute -inset-1.5 rounded-full border-[3px] border-primary/20 border-t-primary transition-opacity motion-safe:animate-spin', procesando ? 'opacity-100' : 'opacity-0')} aria-hidden />
        </span>
        <AuthHeading title={cuenta.nombre || usuarioVisible(cuenta)} subtitle={subtitulo} />
      </div>
      {children}
      <div className="flex flex-wrap justify-between gap-1 border-t border-line pt-2">
        <button type="button" disabled={procesando} onClick={onOtra} className={ENLACE}>Usar otra cuenta</button>
        <button type="button" disabled={procesando} onClick={onOlvidar} className={ENLACE}>Quitar de este dispositivo</button>
      </div>
    </div>
  );
}
