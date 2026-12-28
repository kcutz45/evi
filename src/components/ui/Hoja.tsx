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

import { X } from 'lucide-react';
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
  // Panel a la derecha en PC (MarcoHoja).
  lateral?: boolean;
  sinEntrada?: boolean;
  children: ReactNode;
}

export function Hoja({ titulo, subtitulo, onCerrar, onEnviar, tamano, amplia = false, centrada = false, lateral = false, sinEntrada = false, children }: HojaProps) {
  const idTitulo = useId();
  const ancho = tamano ?? (amplia ? 'amplia' : 'normal');
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    onEnviar?.();
  };
  return (
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} centrada={centrada} lateral={lateral} sinEntrada={sinEntrada}
      clasePanel={cn(centrada ? 'max-h-[85%]' : 'max-h-[90%]', !lateral && 'md:max-h-full', ancho === 'medio' && 'md:max-w-2xl', ancho === 'amplia' && 'md:max-w-5xl')}>
      <h2 id={idTitulo} className="pr-11 text-lg font-semibold tracking-tight text-dark">{titulo}</h2>
      {subtitulo && <p className="mt-1 text-sm font-normal text-muted">{subtitulo}</p>}
      <form onSubmit={enviar} noValidate className={cn('mt-4 flex flex-col gap-4', lateral && 'md:flex-1')}>{children}</form>
      {/* Al final: así el primer campo, y no la X, recibe el foco al abrir. */}
      <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full text-muted hover:bg-light hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:right-4 md:top-4"><X size={18} aria-hidden /></button>
    </MarcoHoja>
  );
}
