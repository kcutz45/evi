/**
 * PanelTransferencias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña «Transferencias» de /caja: lo que falta confirmar
 *            contra el banco (con el total) y lo revisado en 60 días.
 *
 * POR QUÉ EXISTE: Entrega 1B, cola manual (decidido con el dueño el
 *            11-dic-2026): el cajero anota la transferencia al cobrar y el
 *            Dueño o el gerente la confirman al ver la alerta del banco.
 *            Ni «llegó» ni «no llegó» mueven dinero; es una revisión.
 *
 * DEPENDE DE: components/erp/EsqueletoLista.tsx, components/ui/Button.tsx,
 *             lib/transferencias.ts, lib/formatCurrency.ts, FilaTransferencia.tsx
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatCurrency';
import { SIN_PERMISO_TRANSFERENCIAS, type ColaSeparada } from '@/lib/transferencias';
import type { ResultadoRevision } from '@/types/transferencias';
import { FilaTransferencia } from './FilaTransferencia';

export interface PanelTransferenciasProps {
  cola: ColaSeparada;
  isLoading: boolean;
  error: string | null;
  guardando: string | null;
  onReintentar: () => void;
  onRevisar: (pagoId: string, resultado: ResultadoRevision, nota: string) => Promise<string | null>;
}

function Resumen({ cola }: { cola: ColaSeparada }) {
  const n = cola.porConfirmar.length;
  return (
    <div className="flex flex-col gap-1 rounded-card bg-surface px-4 py-3 shadow-card ring-1 ring-line">
      <p className="text-sm font-semibold text-dark">
        {n === 0 ? 'No hay transferencias por confirmar.'
          : <><span className="tabular">{formatCurrency(cola.totalPorConfirmar)}</span> por confirmar · {n} {n === 1 ? 'transferencia' : 'transferencias'}</>}
      </p>
      <p className="text-xs text-muted">
        Abrí la alerta del banco en tu correo o en la app del banco y marcá si llegó. Confirmar no mueve dinero: solo deja dicho quién lo revisó.
      </p>
      {cola.noLlegaron > 0 && (
        <p className="text-xs font-medium text-gold-ink">
          {cola.noLlegaron === 1 ? '1 quedó como «no llegó»' : `${cola.noLlegaron} quedaron como «no llegó»`}: decidí si anulás la venta o le cobrás al cliente.
        </p>
      )}
    </div>
  );
}

export function PanelTransferencias({ cola, isLoading, error, guardando, onReintentar, onRevisar }: PanelTransferenciasProps) {
  const vacia = cola.porConfirmar.length === 0 && cola.revisadas.length === 0;
  if (isLoading && vacia) return <EsqueletoLista />;
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
        <p className="font-semibold">{error}</p>
        {error !== SIN_PERMISO_TRANSFERENCIAS && <Button variant="soft" onClick={onReintentar}>Reintentar</Button>}
      </div>
    );
  }
  const fila = (t: ColaSeparada['revisadas'][number]) => (
    <FilaTransferencia key={t.id} t={t} guardando={guardando === t.id} recargando={isLoading} onRevisar={(r, nota) => onRevisar(t.id, r, nota)} />
  );
  return (
    <section aria-label="Transferencias por confirmar" className="flex flex-col gap-3">
      <Resumen cola={cola} />
      {cola.porConfirmar.length > 0 && <ul className="flex flex-col gap-1.5">{cola.porConfirmar.map(fila)}</ul>}
      {cola.revisadas.length > 0 && (
        <>
          <h2 className="mt-2 text-base font-semibold text-dark">Revisadas en los últimos 60 días</h2>
          <ul className="flex flex-col gap-1.5">{cola.revisadas.map(fila)}</ul>
        </>
      )}
      {vacia && <p className="px-1 text-sm text-muted">Cuando alguien cobre con transferencia o depósito, aparece aquí.</p>}
    </section>
  );
}
