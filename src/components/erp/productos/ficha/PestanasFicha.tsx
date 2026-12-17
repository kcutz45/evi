/**
 * PestanasFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las pestañas de la ficha del producto: Resumen (precios,
 *            costo, variantes, códigos), Movimientos y Lotes.
 *
 * POR QUÉ EXISTE: Un solo lugar para todo el artículo (17-dic-2026).
 *            Los movimientos van aparte para no llenar el resumen. La
 *            pestaña va en la dirección (?vista=movimientos).
 *
 * DEPENDE DE: lib/routes.ts, lib/cn.ts
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { rutaProducto } from '@/lib/routes';

export type VistaFicha = 'resumen' | 'movimientos' | 'lotes';

export const vistaFicha = (v: string | null): VistaFicha => (v === 'movimientos' || v === 'lotes' ? v : 'resumen');

// lotes = cuántos grupos de lotes tiene: sin lotes no hay pestaña.
export function PestanasFicha({ productoId, vista, lotes }: { productoId: string; vista: VistaFicha; lotes: number }) {
  const pestanas: { vista: VistaFicha; texto: string }[] = [
    { vista: 'resumen', texto: 'Resumen' },
    { vista: 'movimientos', texto: 'Movimientos' },
    ...(lotes > 0 || vista === 'lotes' ? [{ vista: 'lotes' as const, texto: `Lotes (${lotes})` }] : []),
  ];
  return (
    <nav aria-label="Partes del producto" className="flex gap-1 border-b border-line">
      {pestanas.map((p) => (
        <Link key={p.vista} href={`${rutaProducto(productoId)}?vista=${p.vista}`} replace scroll={false}
          aria-current={vista === p.vista ? 'page' : undefined}
          className={cn('-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-4 text-sm font-semibold transition-colors lg:min-h-10',
            vista === p.vista ? 'border-primary text-dark' : 'border-transparent text-muted hover:text-dark')}>
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
