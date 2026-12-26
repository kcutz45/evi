/**
 * PanelTransferencias.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña «Transferencias» de /caja: lo que falta confirmar
 *            contra el banco (con el total) y lo revisado en 60 días,
 *            abriendo HojaRevisionTransferencia al tocar una fila.
 *
 * POR QUÉ EXISTE: Entrega 1B, cola manual: el cajero anota la
 *            transferencia y quien supervisa confirma desde una ventana
 *            emergente ordenada para no llenar la pantalla de botones.
 *
 * DEPENDE DE: components/erp/EsqueletoLista.tsx, components/ui/Button.tsx,
 *             lib/transferencias.ts, lib/formatCurrency.ts,
 *             FilaTransferencia.tsx, HojaRevisionTransferencia.tsx
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight } from 'lucide-react';
import { useState } from 'react';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { VacioErp } from '@/components/erp/VacioErp';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatCurrency';
import { SIN_PERMISO_TRANSFERENCIAS, type ColaSeparada } from '@/lib/transferencias';
import type { ResultadoRevision, TransferenciaEntrante } from '@/types/transferencias';
import { FilaTransferencia } from './FilaTransferencia';
import { HojaRevisionTransferencia } from './HojaRevisionTransferencia';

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-dark">
          {n === 0 ? 'No hay transferencias por confirmar.' : <><span className="tabular">{formatCurrency(cola.totalPorConfirmar)}</span> por confirmar</>}
        </p>
        {n > 0 && <Badge tone="gold">{n} {n === 1 ? 'pendiente' : 'pendientes'}</Badge>}
      </div>
      <p className="text-xs text-muted">Presione una transferencia para revisar en el banco si ya entró (no mueve dinero).</p>
      {cola.noLlegaron > 0 && (
        <p className="text-xs font-medium text-gold-ink">
          {cola.noLlegaron === 1 ? '1 quedó como «no llegó»' : `${cola.noLlegaron} quedaron como «no llegó»`}: decida si anula la venta o le cobra al cliente.
        </p>
      )}
    </div>
  );
}

export function PanelTransferencias({ cola, isLoading, error, guardando, onReintentar, onRevisar }: PanelTransferenciasProps) {
  const [revisando, setRevisando] = useState<TransferenciaEntrante | null>(null);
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
  const fila = (t: TransferenciaEntrante) => (
    <FilaTransferencia key={t.id} t={t} recargando={isLoading} onRevisarClick={setRevisando} />
  );
  const guardar = async (resultado: ResultadoRevision, nota: string) => {
    if (!revisando) return null;
    const err = await onRevisar(revisando.id, resultado, nota);
    if (!err) setRevisando(null);
    return err;
  };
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
      {vacia && <VacioErp Icon={ArrowLeftRight} mensaje="Cuando alguien cobre con transferencia o depósito, aparece aquí." />}
      {revisando && (
        <HojaRevisionTransferencia key={revisando.id} t={revisando} guardando={guardando === revisando.id}
          onGuardar={guardar} onCerrar={() => setRevisando(null)} />
      )}
    </section>
  );
}
