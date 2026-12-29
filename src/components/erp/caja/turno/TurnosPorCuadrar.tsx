/**
 * TurnosPorCuadrar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Vista de la pestaña «Turnos y arqueos» en /caja: muestra
 *            los turnos cerrados pendientes de revisión y cuadre con
 *            confirmación inline (incluye regla de auditoría del Dueño).
 *
 * POR QUÉ EXISTE: Separa el historial y revisión de arqueos del turno
 *            operativo actual (Decisión 1 de docs/ERP_VENTAS.md).
 *
 * DEPENDE DE: Button, lib/dates.ts, lib/formatCurrency.ts,
 *             lib/movimientoCaja.ts, lib/ventaSchemas.ts
 * USADO EN:   components/erp/caja/turno/PantallaCaja.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { estadoDiferenciaCaja } from '@/lib/movimientoCaja';
import type { TurnoPorCuadrar } from '@/lib/ventaSchemas';

interface TurnosPorCuadrarProps {
  turnos: TurnoPorCuadrar[];
  esDueno: boolean;
  ocupado: boolean;
  error: string | null;
  onCuadrar: (turnoId: string) => Promise<boolean>;
}

function AccionCuadre({ propio, esDueno, confirmando, ocupado, onPedir, onCancelar, onConfirmar }: {
  propio: boolean; esDueno: boolean; confirmando: boolean; ocupado: boolean;
  onPedir: () => void; onCancelar: () => void; onConfirmar: () => void;
}) {
  if (propio && !esDueno) {
    return <p className="text-xs text-muted">Este turno fue abierto o cerrado por su usuario: debe revisarlo otro encargado o el dueño.</p>;
  }
  if (!confirmando) {
    return (
      <div className="flex justify-end">
        <Button variant="soft" icon={<ClipboardCheck size={15} aria-hidden />} onClick={onPedir} disabled={ocupado}>
          {propio ? 'Aprobar conciliación propia' : 'Aprobar conciliación'}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-surface px-3 py-2 ring-1 ring-line">
      <span className="text-xs font-medium text-dark">
        {propio ? '¿Confirma aprobar la conciliación de su propio turno? (Queda registrado en auditoría.)' : '¿Confirma aprobar la conciliación y registrar la diferencia contable?'}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onCancelar} disabled={ocupado}>Cancelar</Button>
        <Button variant="mint" icon={<CheckCircle2 size={15} aria-hidden />} onClick={onConfirmar} disabled={ocupado}>
          {ocupado ? 'Procesando…' : 'Confirmar conciliación'}
        </Button>
      </div>
    </div>
  );
}

function FilaTurno({ turno, esDueno, ocupado, onCuadrar }: {
  turno: TurnoPorCuadrar; esDueno: boolean; ocupado: boolean; onCuadrar: () => Promise<boolean>;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const estado = estadoDiferenciaCaja(turno.diferencia);
  const confirmar = async () => { if (await onCuadrar()) setConfirmando(false); };
  return (
    <li className="flex flex-col gap-3 rounded-tile bg-light p-3.5 ring-1 ring-line">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-semibold text-dark">
            <span className="whitespace-nowrap">{diaDeMarcaGT(turno.cerradoEn)}</span>
            <span aria-hidden>·</span>
            <span className="whitespace-nowrap">{horaGT(turno.abiertoEn)} – {horaGT(turno.cerradoEn)}</span>
          </p>
          <p className="tabular mt-0.5 text-xs text-muted">
            Saldo esperado {formatCurrency(turno.esperado)} · Contado {formatCurrency(turno.contado)}
          </p>
        </div>
        <span className={cn('tabular rounded-full px-2.5 py-0.5 text-xs font-medium',
          estado.tono === 'mint' ? 'bg-mint-soft text-mint-dark' : 'bg-gold-soft text-gold-ink')}>
          {estado.etiqueta}
        </span>
      </div>
      <AccionCuadre propio={turno.propio} esDueno={esDueno} confirmando={confirmando} ocupado={ocupado}
        onPedir={() => setConfirmando(true)} onCancelar={() => setConfirmando(false)} onConfirmar={() => void confirmar()} />
    </li>
  );
}

export function TurnosPorCuadrar({ turnos, esDueno, ocupado, error, onCuadrar }: TurnosPorCuadrarProps) {
  if (turnos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-sheet bg-surface px-6 py-12 text-center shadow-card ring-1 ring-line">
        <span className="grid size-11 place-items-center rounded-tile bg-mint-soft text-mint-dark">
          <CheckCircle2 size={20} aria-hidden />
        </span>
        <p className="text-base font-semibold tracking-tight text-dark">Sin turnos pendientes de conciliación</p>
        <p className="max-w-md text-sm text-muted">Todos los arqueos cerrados se encuentran conciliados.</p>
      </div>
    );
  }
  return (
    <section aria-label="Turnos pendientes de conciliación" className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-dark">Turnos cerrados pendientes de conciliación</h2>
          <p className="text-xs text-muted">Revise el arqueo; al aprobar la conciliación, cualquier diferencia se registra en Diferencias de caja.</p>
        </div>
        <span className="tabular rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-medium text-gold-ink">{turnos.length}</span>
      </div>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">{error}</p>}
      <ul className="flex flex-col gap-2">
        {turnos.map((t) => (
          <FilaTurno key={t.id} turno={t} esDueno={esDueno} ocupado={ocupado} onCuadrar={() => onCuadrar(t.id)} />
        ))}
      </ul>
    </section>
  );
}
