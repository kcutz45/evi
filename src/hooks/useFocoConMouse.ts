/**
 * useFocoConMouse.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pone el cursor en un campo al abrirse, solo si hay mouse.
 *
 * POR QUÉ EXISTE: En el celular el `autoFocus` abre el teclado sin que
 *            nadie lo pida y tapa los botones (Exacto, Cobrar). Va aquí y
 *            no en cada pantalla para que ningún campo nuevo lo repita.
 *            Se revisa en un efecto: el servidor no sabe si hay mouse.
 *
 * DEPENDE DE: lib/dispositivo.ts
 * USADO EN:   components/ui/Input.tsx, components/ui/CampoMonto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useImperativeHandle, useRef, type ForwardedRef } from 'react';
import { tieneMouse } from '@/lib/dispositivo';

// `externa`: la referencia que pidió la pantalla, si pidió una; recibe el mismo campo.
export function useFocoConMouse(activo: boolean, externa: ForwardedRef<HTMLInputElement> = null) {
  const campo = useRef<HTMLInputElement>(null);
  useImperativeHandle(externa, () => campo.current as HTMLInputElement);
  // Igual que `autoFocus`: solo cuenta lo que se pidió al aparecer el campo.
  const alAparecer = useRef(activo);
  useEffect(() => {
    if (alAparecer.current && tieneMouse()) campo.current?.focus();
  }, []);
  return campo;
}
