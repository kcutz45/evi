/**
 * EntradaExitosa.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Bienvenida mientras se abre el sistema.
 *
 * POR QUÉ EXISTE: Pedido del dueño (26-dic-2026): entre el acceso correcto
 *            y el Panel hay un momento en que parecía que nada pasaba.
 *
 * DEPENDE DE: PantallaMascota
 * USADO EN:   components/auth/LoginPantalla.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { primerNombre } from '@/lib/primerNombre';
import { PantallaMascota } from './PantallaMascota';

export function EntradaExitosa({ nombre }: { nombre: string }) {
  const primero = primerNombre(nombre);
  return <PantallaMascota titulo={`Le damos la bienvenida${primero && `, ${primero}`}`} detalle="Preparando su información…" />;
}
