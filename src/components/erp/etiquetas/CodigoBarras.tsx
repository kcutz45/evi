/**
 * CodigoBarras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Dibuja un código en Code 128 como SVG (barras negras con
 *            su zona en blanco a los lados).
 *
 * POR QUÉ EXISTE: Las etiquetas se imprimen desde el navegador; un SVG
 *            se ve nítido en cualquier impresora. Las barras salen de
 *            lib/code128.ts.
 *
 * USADO EN:   components/erp/etiquetas/Etiqueta.tsx
 * ---------------------------------------------------------------
 */
import { barrasCode128 } from '@/lib/code128';
import { cn } from '@/lib/cn';

// Zona en blanco a cada lado: 10 módulos, como pide Code 128.
const MARGEN = 10;

export function CodigoBarras({ codigo, className }: { codigo: string; className?: string }) {
  const { barras, ancho } = barrasCode128(codigo);
  if (ancho === 0) return null;
  return (
    <svg viewBox={`0 0 ${ancho + MARGEN * 2} 40`} preserveAspectRatio="none" role="img" aria-label={`Código ${codigo}`}
      className={cn('block w-full text-black', className)}>
      {barras.map((b) => <rect key={b.x} x={b.x + MARGEN} y={0} width={b.ancho} height={40} fill="currentColor" />)}
    </svg>
  );
}
