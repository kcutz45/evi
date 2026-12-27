/**
 * PestanasVentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las dos partes de Ventas: «Registro» (cada venta del día) y
 *            «Reporte» (cifras, horas y productos por día o mes).
 *
 * POR QUÉ EXISTE: El dueño busca primero sus ventas; el reporte se conserva
 *            al lado. Va en la dirección para volver a la misma.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   app/(erp)/ventas/page.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { RUTA_REPORTE_VENTAS, RUTA_VENTAS } from '@/lib/routes';

export type VistaVentas = 'registro' | 'reporte';

const PESTANAS: { vista: VistaVentas; texto: string; href: string }[] = [
  { vista: 'registro', texto: 'Registro', href: RUTA_VENTAS },
  { vista: 'reporte', texto: 'Reporte', href: RUTA_REPORTE_VENTAS },
];

export function PestanasVentas({ vista }: { vista: VistaVentas }) {
  return (
    <nav aria-label="Ventas" className="flex w-full gap-1 rounded-card bg-surface p-1 shadow-card ring-1 ring-line sm:w-fit print:hidden">
      {PESTANAS.map((p) => (
        <Link key={p.vista} href={p.href} replace aria-current={vista === p.vista ? 'page' : undefined}
          className={cn('inline-flex min-h-11 flex-1 items-center justify-center rounded-tile px-4 text-sm font-medium transition-colors lg:min-h-10',
            vista === p.vista ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-muted hover:bg-track hover:text-dark')}>
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
