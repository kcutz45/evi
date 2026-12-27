/**
 * AvatarMascota.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pinta las tres poses de la gatita superpuestas y realiza
 *            la transición fluida de opacidad y escala entre ellas.
 *
 * POR QUÉ EXISTE: Mantener las tres imágenes montadas evita parpadeos
 *            y saltos al pasar de reposo a saludo o guía, y aplica la
 *            animación de calma únicamente en estado normal.
 *
 * DEPENDE DE: next/image, lib/cn.ts, components/mascota/datosMascota.ts
 * USADO EN:   components/mascota/MascotaFlotante.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Image from 'next/image';
import { cn } from '@/lib/cn';
import {
  DIMENSION_MASCOTA,
  ESTADOS_MASCOTA,
  IMAGENES_MASCOTA,
  type EstadoMascota,
} from './datosMascota';

interface AvatarMascotaProps {
  estado: EstadoMascota;
}

export function AvatarMascota({ estado }: AvatarMascotaProps) {
  const enCalma = estado === 'reposo';

  return (
    <span
      aria-hidden
      className={cn(
        'relative block h-full w-full origin-bottom transition-transform duration-300 ease-out',
        enCalma ? 'motion-safe:animate-mascota-calma' : 'scale-[1.03]',
      )}
    >
      {ESTADOS_MASCOTA.map((pose) => {
        const activa = pose === estado;
        return (
          <Image
            key={pose}
            src={IMAGENES_MASCOTA[pose]}
            alt=""
            width={DIMENSION_MASCOTA.ancho}
            height={DIMENSION_MASCOTA.alto}
            priority
            draggable={false}
            className={cn(
              'pointer-events-none absolute inset-0 h-full w-full select-none object-contain object-bottom drop-shadow-md transition-all duration-300 ease-out',
              activa ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
            )}
          />
        );
      })}
    </span>
  );
}
