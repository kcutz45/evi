/**
 * MascotaEvi.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La gatita del dueño, apoyada en el mostrador: sigue el
 *            cursor con la mirada y cierra los ojos mientras se escribe
 *            el PIN o la contraseña.
 *
 * POR QUÉ EXISTE: Le da vida al acceso y comunica que la clave es
 *            privada. Dibujo propio en SVG hecho a partir de sus fotos
 *            (26-dic-2026), decorativo (aria-hidden).
 *
 * DEPENDE DE: hooks/useMirada.ts, components/auth/mascota/
 * USADO EN:   app/(auth)/layout.tsx, components/auth/PortadaAcceso.tsx, components/auth/PantallaMascota.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useId } from 'react';
import { useMirada } from '@/hooks/useMirada';
import { cn } from '@/lib/cn';
import { CabezaGata } from './mascota/CabezaGata';
import { ColaGata, LomoGata, PatasGata, PechoGata } from './mascota/CuerpoGata';

export function MascotaEvi({ className, dormida = false }: { className?: string; dormida?: boolean }) {
  const { svg, pupilas, discreto } = useMirada();
  // Los degradados van con id propio: puede haber dos mascotas en la página.
  const id = useId();
  return (
    <svg ref={svg} viewBox="14 14 506 282" aria-hidden className={cn('h-auto', className)}>
      <ColaGata />
      <LomoGata id={id} />
      <PechoGata id={id} />
      <CabezaGata id={id} pupilas={pupilas} cerrados={discreto || dormida} />
      <PatasGata id={id} />
    </svg>
  );
}
