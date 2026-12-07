/**
 * flechas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: ↑ ↓ pasan de un campo al siguiente dentro de una lista de
 *            renglones («¿cuántas?» y combo). Enter lo maneja el formulario.
 *
 * POR QUÉ EXISTE: En caja se anota sabor por sabor sin soltar el teclado;
 *            las dos ventanas lo usan igual.
 *
 * USADO EN:   components/erp/vender/HojaProducto.tsx, HojaVenderCombo.tsx
 * ---------------------------------------------------------------
 */
import type { KeyboardEvent } from 'react';

export function flechas(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const campos = [...(e.currentTarget.closest('form') ?? e.currentTarget).querySelectorAll('input')];
  const sig = campos[campos.indexOf(document.activeElement as HTMLInputElement) + (e.key === 'ArrowDown' ? 1 : -1)];
  if (sig) { e.preventDefault(); sig.focus(); }
}
