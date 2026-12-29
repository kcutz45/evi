/**
 * MotivoAnular.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Parte final de las ventanas de anular: el motivo, el error
 *            del servidor y el botón; más el bloque «Listo» del resultado.
 *
 * POR QUÉ EXISTE: Anular una compra y anular una entrega piden lo mismo
 *            (motivo de 5 letras o más, error dentro de la ventana sin
 *            perder lo escrito). Un solo lugar para esas reglas.
 *
 * DEPENDE DE: components/ui/Input.tsx, lib/constants.ts
 * USADO EN:   components/erp/compras/anular/HojaAnular.tsx,
 *             components/erp/compras/anular/HojaAnularEntrega.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/Input';
import { MOTIVO_MAXIMO, MOTIVO_MINIMO } from '@/lib/constants';

export const BOTON_ANULAR = 'inline-flex h-12 items-center justify-center rounded-tile px-4 font-semibold';
export const PUNTO_ANULAR = 'rounded-tile bg-light p-3 text-sm font-normal';

export const motivoCorto = (motivo: string) => motivo.trim().length < MOTIVO_MINIMO;

interface MotivoAnularProps {
  motivo: string;
  onMotivo: (m: string) => void;
  intento: boolean;
  error: string | null;
  anulando: boolean;
  placeholder: string;
  textoBoton: string;
}

export function MotivoAnular({ motivo, onMotivo, intento, error, anulando, placeholder, textoBoton }: MotivoAnularProps) {
  return (
    <>
      <Input label="Motivo de anulación" placeholder={placeholder} maxLength={MOTIVO_MAXIMO}
        value={motivo} onChange={(e) => onMotivo(e.target.value)}
        error={intento && motivoCorto(motivo) ? `Contanos el motivo (mínimo ${MOTIVO_MINIMO} letras).` : undefined} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink ring-1 ring-gold">{error}</p>}
      <button type="submit" disabled={anulando} className={`${BOTON_ANULAR} bg-fuerte text-fuerte-ink hover:bg-fuerte-soft disabled:opacity-40`}>
        {anulando ? 'Anulando…' : textoBoton}
      </button>
    </>
  );
}

// Resultado dentro de la misma ventana: qué quedó y qué sigue.
export function ListoAnular({ titulo, children, onCerrar }: { titulo: string; children: ReactNode; onCerrar: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="flex items-center gap-2 rounded-tile bg-mint-soft p-3 font-semibold text-mint-ink dark:text-mint-dark">
        <CircleCheck size={20} aria-hidden /> {titulo}
      </p>
      {children}
      <button type="button" onClick={onCerrar} autoFocus className={`${BOTON_ANULAR} bg-light hover:bg-line`}>Listo</button>
    </div>
  );
}
