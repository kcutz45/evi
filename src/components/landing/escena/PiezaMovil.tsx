/**
 * PiezaMovil.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un grupo del dibujo que el recorrido puede mover.
 *
 * POR QUÉ EXISTE: Ata cada parte con su guion por nombre y la deja en su lugar
 *            inicial desde el servidor, sin saltos al cargar.
 *
 * DEPENDE DE: lib/escenaPortada.ts
 * USADO EN:   components/landing/escena/*
 * ---------------------------------------------------------------
 */

import type { ReactNode } from 'react';
import { posar, type Pieza } from '@/lib/escenaPortada';

export function PiezaMovil({ nombre, children }: { nombre: Pieza; children: ReactNode }) {
  return <g data-pieza={nombre} {...posar(nombre, 0)}>{children}</g>;
}
