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

export type VistaReporte = 'ventas' | 'contador';

const PESTANAS: { vista: VistaReporte; texto: string; href: string }[] = [
  { vista: 'ventas', texto: 'Ventas', href: `${RUTA_REPORTES_ERP}?vista=ventas` },
  { vista: 'contador', texto: 'Para el contador', href: `${RUTA_REPORTES_ERP}?vista=contador` },
];

export function PestanasReportes({ vista }: { vista: VistaReporte }) {
  return (
    <nav aria-label="Reportes" className="flex gap-1 border-b border-line print:hidden">
      {PESTANAS.map((p) => (
        <Link key={p.vista} href={p.href} replace aria-current={vista === p.vista ? 'page' : undefined}
          className={cn('-mb-px inline-flex min-h-[44px] items-center border-b-2 px-4 text-sm font-semibold transition-colors lg:min-h-10',
            vista === p.vista ? 'border-primary text-dark' : 'border-transparent text-muted hover:text-dark')}>
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
