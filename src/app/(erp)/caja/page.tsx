/**
 * page.tsx (/caja)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Caja del ERP. Arriba, el acceso a Cuentas de dinero
 *            (ya funciona); abajo, qué hará la caja registradora y en qué
 *            fase llega (docs/ERP_APP.md).
 * USADO EN:   ruta /caja
 * ---------------------------------------------------------------
 */
import { ChevronRight, Landmark } from 'lucide-react';
import Link from 'next/link';
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_CAJA, RUTA_CUENTAS_DINERO } from '@/lib/routes';

// La caja registradora viene después; las cuentas de dinero ya funcionan.
export default function CajaPage() {
  return (
    <div className="flex flex-col gap-5">
      <Link href={RUTA_CUENTAS_DINERO} className="flex items-center gap-3 rounded-card bg-surface p-4 ring-1 ring-line hover:ring-dark">
        <span className="grid size-12 place-items-center rounded-tile bg-fuerte text-fuerte-ink"><Landmark size={22} aria-hidden /></span>
        <span className="flex-1">
          <span className="block text-lg font-black">Cuentas de dinero</span>
          <span className="block text-sm font-semibold text-muted">Cajón, bancos y caja chica con su saldo</span>
        </span>
        <ChevronRight size={20} className="text-muted" aria-hidden />
      </Link>
      <ModuloEnConstruccion ruta={RUTA_CAJA} />
    </div>
  );
}
