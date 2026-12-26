/**
 * PestanasReportes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las dos pestañas de Reportes: «Ventas» (cuánto y qué se
 *            vendió) y «Para el contador» (IVA, libro de compras, saldos).
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) que lo del contador vaya
 *            aparte: al dueño le interesan las ventas. La pestaña va en
 *            la dirección (?vista=contador) para volver a la misma.
 *
 * DEPENDE DE: lib/routes.ts, lib/cn.ts
 * USADO EN:   app/(erp)/reportes-erp/page.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { RUTA_REPORTES_ERP } from '@/lib/routes';

export type VistaReporte = 'negocio' | 'contador';

const PESTANAS: { vista: VistaReporte; texto: string; href: string }[] = [
  { vista: 'negocio', texto: 'Análisis del negocio', href: `${RUTA_REPORTES_ERP}?vista=negocio` },
  { vista: 'contador', texto: 'Para el contador', href: `${RUTA_REPORTES_ERP}?vista=contador` },
];

export function PestanasReportes({ vista }: { vista: VistaReporte }) {
  return (
    <nav aria-label="Reportes" className="sin-barra flex w-full gap-1 overflow-x-auto rounded-card bg-surface p-1 shadow-card ring-1 ring-line md:w-fit print:hidden">
      {PESTANAS.map((p) => (
        <Link key={p.vista} href={p.href} replace aria-current={vista === p.vista ? 'page' : undefined}
          className={cn('inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-tile px-3 text-sm font-medium transition-colors lg:min-h-10 lg:px-3.5',
            vista === p.vista ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'text-muted hover:bg-track hover:text-dark')}>
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
