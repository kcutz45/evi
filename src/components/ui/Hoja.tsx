/**
 * Hoja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja que sube desde abajo (bottom sheet) con título,
 *            subtítulo y contenido libre.
 *
 * POR QUÉ EXISTE: Nueva cuenta, transferir, ajustar saldo, elegir
 *            cuenta, abonar a una meta… todas son la misma hoja con
 *            distinto contenido. Un solo lugar para el fondo oscuro, la
 *            animación y la accesibilidad del diálogo.
 * ---------------------------------------------------------------
 */
'use client';

import { useId, type FormEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { MarcoHoja } from './MarcoHoja';

interface HojaProps {
  titulo: string;
  subtitulo?: string;
  onCerrar: () => void;
  // Enter: si viene, el contenido es un formulario y su botón es type="submit".
  onEnviar?: () => void;
  // Ancho en PC: normal (512px), medio (672px, conteo de caja) o amplia (1024px, 16 sabores).
  tamano?: 'normal' | 'medio' | 'amplia';
  amplia?: boolean;
  centrada?: boolean;
  children: ReactNode;
}

export function Hoja({ titulo, subtitulo, onCerrar, onEnviar, tamano, amplia = false, centrada = false, children }: HojaProps) {
  const idTitulo = useId();
  const ancho = tamano ?? (amplia ? 'amplia' : 'normal');
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    onEnviar?.();
  };
  return (
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} centrada={centrada}
      clasePanel={cn(centrada ? 'max-h-[85dvh]' : 'max-h-[90dvh]', ancho === 'medio' && 'md:max-w-2xl', ancho === 'amplia' && 'md:max-w-5xl')}>
      <h2 id={idTitulo} className="text-lg font-semibold tracking-tight text-dark">{titulo}</h2>
      {subtitulo && <p className="mt-1 text-sm font-normal text-muted">{subtitulo}</p>}
      <form onSubmit={enviar} noValidate className="mt-4 flex flex-col gap-4">{children}</form>
    </MarcoHoja>
  );
}
