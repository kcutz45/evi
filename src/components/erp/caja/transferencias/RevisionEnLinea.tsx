/**
 * RevisionEnLinea.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Confirmar dentro de la misma fila si una transferencia
 *            llegó o no llegó, con nota (obligatoria si no llegó).
 *
 * POR QUÉ EXISTE: «Llegó» no se puede deshacer: un toque suelto no debe
 *            darla por recibida. Se pide un segundo paso corto en el mismo
 *            lugar, sin abrir una hoja, para revisar varias seguidas.
 *
 * DEPENDE DE: components/ui/Button.tsx, lib/constants.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/transferencias/FilaTransferencia.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { MAX_LARGO_NOTA_TRANSFERENCIA, MOTIVO_MINIMO_NO_LLEGO } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ResultadoRevision } from '@/types/transferencias';

interface RevisionEnLineaProps {
  resultado: ResultadoRevision;
  monto: number;
  cuenta: string;
  guardando: boolean;
  onGuardar: (nota: string) => Promise<string | null>;
  onCancelar: () => void;
}

export function RevisionEnLinea({ resultado, monto, cuenta, guardando, onGuardar, onCancelar }: RevisionEnLineaProps) {
  const id = useId();
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const llego = resultado === 'confirmada';
  const falta = !llego && nota.trim().length < MOTIVO_MINIMO_NO_LLEGO;
  const guardar = async () => {
    const e = await onGuardar(nota);
    if (e) setError(e);
  };

  return (
    // Esc en cualquier parte del bloque cancela, salvo mientras guarda (no se pierde el error).
    <div className="flex flex-col gap-2 rounded-tile bg-light p-3 ring-1 ring-line"
      onKeyDown={(e) => { if (e.key === 'Escape' && !guardando) { e.stopPropagation(); onCancelar(); } }}>
      <p className="text-sm font-semibold text-dark">
        {llego ? `¿Ya ves ${formatCurrency(monto)} en ${cuenta}? Esto no se puede deshacer.`
          : `¿No aparece ${formatCurrency(monto)} en ${cuenta}?`}
      </p>
      <label htmlFor={id} className="text-xs font-medium text-muted">
        {llego ? 'Nota (opcional): número que da el banco, fecha…' : 'Qué viste en el banco (obligatorio)'}
      </label>
      <textarea id={id} value={nota} onChange={(e) => { setNota(e.target.value); setError(null); }} rows={2}
        maxLength={MAX_LARGO_NOTA_TRANSFERENCIA} autoFocus aria-invalid={error !== null}
        className="resize-y rounded-tile bg-surface px-3 py-2 text-sm text-dark outline-none ring-1 ring-line focus:ring-2 focus:ring-primary" />
      {error && <p role="alert" className="text-xs font-medium text-gold-ink">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancelar} disabled={guardando}>Cancelar</Button>
        <Button variant={llego ? 'mint' : 'primary'} onClick={guardar} disabled={guardando || falta}>
          {guardando ? 'Guardando…' : llego ? 'Sí, llegó' : 'Marcar que no llegó'}
        </Button>
      </div>
    </div>
  );
}
