/**
 * BotonAtajos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón discreto con un teclado que abre la hoja «Atajos de
 *            teclado». Solo aparece en PC, donde hay teclado.
 *
 * POR QUÉ EXISTE: Vender es la pantalla con más teclas (F2, F6–F9) y
 *            nadie las recuerda; la tecla «?» no se descubre sola.
 *
 * DEPENDE DE: hooks/useHojaAtajos.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Keyboard } from 'lucide-react';
import { useHojaAtajos } from '@/hooks/useHojaAtajos';

export function BotonAtajos() {
  const abrir = useHojaAtajos((s) => s.abrir);
  return (
    <button type="button" onClick={abrir} aria-label="Atajos de teclado (?)" title="Atajos de teclado (?)"
      className="hidden h-[52px] w-11 flex-none place-items-center rounded-sheet bg-surface text-dark shadow-card ring-1 ring-fuerte/20 transition-colors hover:bg-track lg:grid print:hidden">
      <Keyboard size={18} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
