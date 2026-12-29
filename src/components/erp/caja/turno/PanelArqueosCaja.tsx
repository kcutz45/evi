/**
 * PanelArqueosCaja.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña «Turnos y arqueos» en /caja: combina los cierres
 *            pendientes de aprobación (TurnosPorCuadrar) con el historial
 *            de arqueos aprobados (`status = 'cuadrada'`), filtros por
 *            cuadre exacto o diferencia y acceso al detalle completo.
 *
 * POR QUÉ EXISTE: Mantiene trazabilidad visible de los cuadres ya
 *            aprobados, que antes dejaban de mostrarse al aprobarse.
 *
 * DEPENDE DE: TurnosPorCuadrar, hooks/useHistorialTurnos.ts,
 *             lib/historialCaja.ts, lib/movimientoCaja.ts, lib/dates.ts
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, Eye } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { useHistorialTurnos } from '@/hooks/useHistorialTurnos';
import { cn } from '@/lib/cn';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { filtrarTurnosAprobados, type FiltroDiferenciaTurno } from '@/lib/historialCaja';
import { estadoDiferenciaCaja } from '@/lib/movimientoCaja';
import type { TurnoPorCuadrar } from '@/lib/ventaSchemas';
import type { TurnoAprobado } from '@/types/historialCaja';
import { TurnosPorCuadrar } from './TurnosPorCuadrar';

interface PanelArqueosCajaProps {
  companyId: string;
  version: number;
  pendientes: TurnoPorCuadrar[];
  esDueno: boolean;
  ocupado: boolean;
  error: string | null;
  onCuadrar: (turnoId: string) => Promise<boolean>;
  onVerTurno: (turno: TurnoAprobado) => void;
}

const FILTROS: { id: FiltroDiferenciaTurno; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'exactos', label: 'Sin diferencia' },
  { id: 'con_diferencia', label: 'Con diferencia' },
];

function FilaTurnoAprobado({ turno, onVer }: { turno: TurnoAprobado; onVer: () => void }) {
  const est = estadoDiferenciaCaja(turno.diferencia);
  return (
    <li className="flex flex-col gap-3 rounded-tile bg-light p-3.5 ring-1 ring-line sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-semibold text-dark">
          <span className="whitespace-nowrap">{diaDeMarcaGT(turno.cerradoEn)}</span>
          <span aria-hidden>·</span>
          <span className="whitespace-nowrap">{horaGT(turno.abiertoEn)} – {horaGT(turno.cerradoEn)}</span>
        </p>
        <p className="tabular mt-0.5 text-xs text-muted">
          Fondo {formatCurrency(turno.fondoInicial)} · Esperado {formatCurrency(turno.esperado)} · Contado {formatCurrency(turno.contado)}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
        <span className={cn('tabular rounded-full px-2.5 py-0.5 text-xs font-medium',
          est.tono === 'mint' ? 'bg-mint-soft text-mint-dark' : 'bg-gold-soft text-gold-ink')}>
          {est.etiqueta}
        </span>
        <button type="button" onClick={onVer}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-surface px-3 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track lg:min-h-9 md:px-2.5">
          <Eye size={14} aria-hidden /> Ver arqueo
        </button>
      </div>
    </li>
  );
}

function ContenidoHistorial({ turnos, visibles, isLoading, error, onRecargar, onVerTurno }: {
  turnos: TurnoAprobado[]; visibles: TurnoAprobado[]; isLoading: boolean; error: string | null;
  onRecargar: () => void; onVerTurno: (t: TurnoAprobado) => void;
}) {
  if (isLoading && turnos.length === 0) return <EsqueletoLista />;
  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-3 text-xs font-medium text-gold-ink">
        <span>{error}</span><Button variant="soft" onClick={onRecargar}>Reintentar</Button>
      </div>
    );
  }
  if (visibles.length === 0) {
    return (
      <VacioErp compacto className="ring-1 ring-line"
        mensaje={turnos.length === 0 ? 'Aún no hay arqueos aprobados en esta empresa.' : 'Ningún arqueo coincide con este filtro.'} />
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {visibles.map((t) => <FilaTurnoAprobado key={t.id} turno={t} onVer={() => onVerTurno(t)} />)}
    </ul>
  );
}

function HistorialAprobados({ companyId, version, onVerTurno }: {
  companyId: string; version: number; onVerTurno: (t: TurnoAprobado) => void;
}) {
  const { data: turnos, isLoading, error, recargar, cortado, limite } = useHistorialTurnos(companyId, version);
  const [filtro, setFiltro] = useState<FiltroDiferenciaTurno>('todos');
  const visibles = useMemo(() => filtrarTurnosAprobados(turnos, filtro), [turnos, filtro]);
  return (
    <section aria-label="Historial de arqueos aprobados" className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-dark">Historial de arqueos aprobados</h2>
          <p className="text-xs text-muted">Registro de cierres ya conciliados, con conteo de efectivo y ventas de la jornada.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" onClick={() => setFiltro(f.id)}
              className={cn('min-h-11 rounded-tile px-3 text-xs font-medium transition-colors lg:min-h-9 md:px-2.5',
                filtro === f.id ? 'bg-fuerte text-fuerte-ink' : 'bg-light text-muted ring-1 ring-line hover:bg-track hover:text-dark')}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {cortado && (
        <p role="status" className="rounded-tile bg-gold-soft px-3.5 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">
          Se muestran los últimos {limite} arqueos aprobados; puede haber cierres anteriores que no salen en esta lista.
        </p>
      )}
      <ContenidoHistorial turnos={turnos} visibles={visibles} isLoading={isLoading} error={error} onRecargar={recargar} onVerTurno={onVerTurno} />
    </section>
  );
}

export function PanelArqueosCaja(p: PanelArqueosCajaProps) {
  return (
    <div className="flex flex-col gap-4">
      {p.pendientes.length > 0 ? (
        <TurnosPorCuadrar turnos={p.pendientes} esDueno={p.esDueno} ocupado={p.ocupado} error={p.error} onCuadrar={p.onCuadrar} />
      ) : (
        <div className="flex items-center gap-2.5 rounded-sheet bg-surface px-4 py-3 text-sm shadow-card ring-1 ring-line">
          <span className="grid size-7 place-items-center rounded-tile bg-mint-soft text-mint-dark">
            <CheckCircle2 size={15} aria-hidden />
          </span>
          <span className="font-medium text-dark">Sin arqueos pendientes de aprobación</span>
          <span className="hidden text-xs text-muted sm:inline">· Todos los cierres se encuentran conciliados.</span>
        </div>
      )}
      <HistorialAprobados companyId={p.companyId} version={p.version} onVerTurno={p.onVerTurno} />
    </div>
  );
}
