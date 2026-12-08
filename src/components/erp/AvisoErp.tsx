/**
 * AvisoErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pastilla oscura abajo al centro: "✓ Producto creado". Se
 *            va sola a los AVISO_ERP_MS.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (FleetFlow): confirmar sin tapar
 *            la pantalla. Lo anuncian los lectores de pantalla (status).
 *
 * DEPENDE DE: lib/constants.ts
 * USADO EN:   app/(erp)/productos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check } from 'lucide-react';
import { useEffect } from 'react';
import { AVISO_ERP_MS } from '@/lib/constants';
import { APARECE_CHECK, CRECE } from './movimiento';

interface AvisoErpProps {
  texto: string | null;
  onCerrar: () => void;
}

export function AvisoErp({ texto, onCerrar }: AvisoErpProps) {
  useEffect(() => {
    if (!texto) return undefined;
    const t = setTimeout(onCerrar, AVISO_ERP_MS);
    return () => clearTimeout(t);
  }, [texto, onCerrar]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center lg:bottom-8">
      {texto && (
        <p className={`${CRECE} flex items-center gap-2 rounded-full bg-fuerte px-4 py-2 text-sm font-medium text-fuerte-ink shadow-float`}>
          <span className={`${APARECE_CHECK} grid h-5 w-5 place-items-center rounded-full bg-mint text-mint-ink`}>
            <Check size={12} strokeWidth={2.5} aria-hidden />
          </span>
          {texto}
        </p>
      )}
    </div>
  );
}
