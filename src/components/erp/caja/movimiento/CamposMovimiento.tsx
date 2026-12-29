/**
 * CamposMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los bloques del movimiento de caja: concepto, tipo de gasto, cuenta de destino, monto y saldo resultante.
 *
 * POR QUÉ EXISTE: Todo se ve en una sola ventana y en orden de importancia (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/movimientosDinero.ts
 * USADO EN:   HojaMovimiento
 * ---------------------------------------------------------------
 */
'use client';

import { useId } from 'react';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import { GASTOS, MOTIVOS, saldoDespues } from '@/lib/movimientosDinero';
import type { CuentaConSaldo, DatosMovimiento, MotivoMovimiento } from '@/types/facturas';
import { CifraTabla } from '../../CifraTabla';

export interface CamposProps { cuenta: CuentaConSaldo; d: DatosMovimiento; cambiar: (c: Partial<DatosMovimiento>) => void }

const TITULO = 'text-base font-semibold text-dark';
const opcion = (activa: boolean) => cn('min-h-11 rounded-tile px-3.5 py-2.5 text-left ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
  activa ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface ring-line hover:ring-dark');

export function Concepto({ motivos, d, cambiar }: Omit<CamposProps, 'cuenta'> & { motivos: MotivoMovimiento[] }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className={TITULO}>Concepto</h3>
      <div role="radiogroup" aria-label="Concepto" className="grid gap-2 sm:grid-cols-2">
        {motivos.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={d.motivo === m} onClick={() => cambiar({ motivo: m })} className={opcion(d.motivo === m)}>
            <span className="block text-sm font-semibold text-dark">{MOTIVOS[m].nombre}</span>
            <span className="block text-xs text-muted">{MOTIVOS[m].ayuda}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function TipoGasto({ d, cambiar }: Omit<CamposProps, 'cuenta'>) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className={TITULO}>Tipo de gasto</h3>
      <div role="radiogroup" aria-label="Tipo de gasto" className="flex flex-wrap gap-2">
        {GASTOS.map((g) => <button key={g} type="button" role="radio" aria-checked={d.gasto === g} onClick={() => cambiar({ gasto: g })} className={cn(opcion(d.gasto === g), 'py-1.5 text-sm text-dark lg:min-h-9')}>{g}</button>)}
      </div>
    </section>
  );
}

export function Destino({ destinos, d, cambiar }: Omit<CamposProps, 'cuenta'> & { destinos: CuentaConSaldo[] }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className={TITULO}>Cuenta de destino</h3>
      {destinos.length === 0 && <p className="text-sm text-gold-ink">No hay otra cuenta registrada. Agregue una en Caja o en Bancos.</p>}
      <div role="radiogroup" aria-label="Cuenta de destino" className="grid gap-2 sm:grid-cols-2">
        {destinos.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={d.destinoId === c.id} onClick={() => cambiar({ destinoId: c.id })} className={opcion(d.destinoId === c.id)}>
            <span className="block break-words text-sm font-semibold text-dark">{c.nombre}</span>
            <span className="tabular block text-xs text-muted">Saldo {formatCurrency(c.saldo)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function Monto({ d, cambiar }: Omit<CamposProps, 'cuenta'>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor={id} className={TITULO}>{d.motivo === 'cuadre_inicial' ? 'Saldo real de la cuenta' : 'Monto'}</label>
      <div className="flex items-center gap-1.5 rounded-tile bg-surface px-4 py-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
        <span className="text-2xl text-muted" aria-hidden>Q</span>
        <input id={id} type="text" inputMode="decimal" autoComplete="off" autoFocus={tieneMouse()} value={d.monto} placeholder="0.00"
          onChange={(e) => cambiar({ monto: escribirMonto(e.target.value, d.monto) })} className="tabular min-w-0 flex-1 bg-transparent text-3xl font-semibold tracking-tight text-dark outline-none placeholder:text-muted-soft" />
      </div>
    </div>
  );
}

export function SaldoResultante({ cuenta, d }: Omit<CamposProps, 'cambiar'>) {
  const despues = saldoDespues(cuenta, d);
  return (
    <dl className="flex flex-col gap-1.5 border-t border-line pt-3.5 text-sm">
      <div className="flex items-baseline justify-between gap-3 text-muted"><dt>Saldo actual</dt><dd><CifraTabla monto={cuenta.saldo} /></dd></div>
      <div className="flex items-baseline justify-between gap-3 text-base font-semibold text-dark"><dt>Saldo resultante</dt><dd><CifraTabla monto={despues ?? cuenta.saldo} /></dd></div>
    </dl>
  );
}
