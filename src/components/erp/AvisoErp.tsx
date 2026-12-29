/**
 * AvisoErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Aviso flotante: confirma algo que se guardó o, con `error`, explica por qué no se pudo.
 *
 * POR QUÉ EXISTE: Los errores salían con un check verde y desaparecían en segundos (dueño, 29-dic-2026): ahora se quedan hasta cerrarlos.
 *
 * DEPENDE DE: lib/constants.ts, movimiento.ts
 * USADO EN:   todas las pantallas del ERP
 * ---------------------------------------------------------------
 */
'use client';

import { Check, TriangleAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import { AVISO_ERP_MS } from '@/lib/constants';
import { APARECE_CHECK, CRECE } from './movimiento';

interface AvisoErpProps {
  texto: string | null;
  error?: boolean;
  onCerrar: () => void;
}

const MARCO = 'pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex justify-center px-4 lg:bottom-8';

export function AvisoErp({ texto, error = false, onCerrar }: AvisoErpProps) {
  useEffect(() => {
    if (!texto || error) return undefined;
    const t = setTimeout(onCerrar, AVISO_ERP_MS);
    return () => clearTimeout(t);
  }, [texto, error, onCerrar]);

  if (error) {
    return (
      <div role="alert" className={MARCO}>
        {texto && (
          <div className={`${CRECE} pointer-events-auto flex max-w-lg items-start gap-2.5 rounded-card bg-surface py-1.5 pl-4 pr-1.5 text-sm text-dark shadow-float ring-1 ring-gold`}>
            <TriangleAlert size={18} className="mt-3 flex-none text-gold-ink" aria-hidden />
            <p className="min-w-0 flex-1 py-2.5 font-medium">{texto}</p>
            <button type="button" onClick={onCerrar} aria-label="Cerrar el aviso" className="grid size-11 flex-none place-items-center rounded-full text-muted hover:bg-light hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><X size={17} aria-hidden /></button>
          </div>
        )}
      </div>
    );
  }
  return (
    <div role="status" aria-live="polite" className={MARCO}>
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
