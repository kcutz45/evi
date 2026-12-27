/**
 * AvisoCuenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Marco de las pantallas de aviso del acceso: ícono en un
 *            círculo, título, explicación y lo que sigue.
 *
 * POR QUÉ EXISTE: «Revise su correo», «Cuenta confirmada» y «El enlace
 *            venció» se ven iguales.
 *
 * DEPENDE DE: ./AuthHeading.tsx
 * USADO EN:   RevisarCorreo.tsx, CuentaConfirmada.tsx, EnlaceVencido.tsx
 * ---------------------------------------------------------------
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { AuthHeading } from './AuthHeading';

interface AvisoCuentaProps { Icon: LucideIcon; tono?: 'mint' | 'gold'; titulo: string; texto: string; children: ReactNode }

export function AvisoCuenta({ Icon, tono = 'mint', titulo, texto, children }: AvisoCuentaProps) {
  return (
    <div className="flex flex-col gap-5">
      <span className={cn('grid size-20 place-items-center self-center rounded-full motion-safe:animate-pop', tono === 'mint' ? 'bg-mint-soft text-mint-dark' : 'bg-gold-soft text-gold-ink')}>
        <Icon size={38} aria-hidden />
      </span>
      <AuthHeading title={titulo} subtitle={texto} />
      {children}
    </div>
  );
}
