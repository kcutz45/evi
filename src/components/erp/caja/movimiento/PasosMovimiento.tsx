/**
 * PasosMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El contenido de cada paso de la ventana «Movimiento»:
 *            sale/entra/otro, por qué, cuánto (con comas de miles), y el
 *            resumen para confirmar.
 *
 * POR QUÉ EXISTE: Un paso a la vez, con opciones grandes y una sola
 *            pregunta, para que no se pierda lo importante. Solo pinta: el
 *            estado vive en AsistenteMovimiento.tsx.
 *
 * DEPENDE DE: lib/movimientosDinero.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/movimiento/AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronRight, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { escribirMonto, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { MOTIVOS, motivosPara, saldoDespues, type GrupoMotivo } from '@/lib/movimientosDinero';
import type { CuentaConSaldo, DatosMovimiento, MotivoMovimiento } from '@/types/facturas';
import { tieneMouse } from '@/lib/dispositivo';

const OPCION = 'flex w-full items-center gap-3 rounded-tile bg-surface p-3.5 text-left ring-1 ring-line transition hover:ring-dark';

function Opcion({ Icon, titulo, ayuda, onClick, tono }: { Icon?: LucideIcon; titulo: string; ayuda: string; onClick: () => void; tono?: string }) {
  return (
    <button type="button" onClick={onClick} className={OPCION}>
      {Icon && <span className={cn('grid size-10 flex-none place-items-center rounded-tile', tono)}><Icon size={20} aria-hidden /></span>}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{titulo}</span>
        <span className="block text-sm font-normal text-muted">{ayuda}</span>
      </span>
      <ChevronRight size={18} className="text-muted" aria-hidden />
    </button>
  );
}

const TIPOS: { g: GrupoMotivo; Icon: LucideIcon; titulo: string; ayuda: string; tono: string }[] = [
  { g: 'sale', Icon: ArrowUpRight, titulo: 'Sale dinero', ayuda: 'Gasto, cargo del banco, retiro, faltante', tono: 'bg-gold-soft text-gold-ink' },
  { g: 'entra', Icon: ArrowDownLeft, titulo: 'Entra dinero', ayuda: 'Aporte del dueño, intereses, sobrante', tono: 'bg-mint-soft text-mint-ink dark:text-mint-dark' },
  { g: 'otro', Icon: ArrowLeftRight, titulo: 'Otro', ayuda: 'Pasar a otra cuenta o saldo al empezar', tono: 'bg-light text-muted' },
];

export function PasoTipo({ onElegir }: { onElegir: (g: GrupoMotivo) => void }) {
  return <div className="flex flex-col gap-2">{TIPOS.map((t) => <Opcion key={t.g} {...t} onClick={() => onElegir(t.g)} />)}</div>;
}

export function PasoMotivo({ cuenta, grupo, onElegir }: { cuenta: CuentaConSaldo; grupo: GrupoMotivo; onElegir: (m: MotivoMovimiento) => void }) {
  const motivos = motivosPara(cuenta).filter((m) => MOTIVOS[m].grupo === grupo);
  return <div className="flex flex-col gap-2">{motivos.map((m) => <Opcion key={m} titulo={MOTIVOS[m].nombre} ayuda={MOTIVOS[m].ayuda} onClick={() => onElegir(m)} />)}</div>;
}

interface PasoMontoProps {
  cuenta: CuentaConSaldo;
  destinos: CuentaConSaldo[];
  d: DatosMovimiento;
  cambiar: (c: Partial<DatosMovimiento>) => void;
}

export function PasoMonto({ cuenta, destinos, d, cambiar }: PasoMontoProps) {
  const id = useId();
  const motivo = d.motivo ? MOTIVOS[d.motivo] : null;
  const despues = saldoDespues(cuenta, d);
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id} className="text-sm font-medium text-muted">{d.motivo === 'cuadre_inicial' ? `¿Cuánto hay de verdad en ${cuenta.nombre}?` : 'Monto'}</label>
      <div className="flex items-center gap-1 rounded-tile bg-surface px-4 py-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-fuerte">
        <span className="text-2xl font-semibold tracking-tight text-muted" aria-hidden>Q</span>
        <input id={id} type="text" inputMode="decimal" autoComplete="off" autoFocus={tieneMouse()} value={d.monto} placeholder="0.00"
          onChange={(e) => cambiar({ monto: escribirMonto(e.target.value, d.monto) })} className="tabular min-w-0 flex-1 bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-line" />
      </div>
      {despues !== null && <p className={cn('tabular text-sm font-medium', despues < 0 ? 'text-gold-ink' : 'text-muted')}>{cuenta.nombre} queda en {formatCurrency(despues)}</p>}
      {d.motivo === 'traslado' && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted">¿A qué cuenta pasa?</p>
          {destinos.length === 0 && <p className="text-sm font-medium text-gold-ink">No hay otra cuenta. Agregue una primero.</p>}
          {destinos.map((c) => (
            <button key={c.id} type="button" aria-pressed={d.destinoId === c.id} onClick={() => cambiar({ destinoId: c.id })}
              className={cn('flex min-h-11 items-center justify-between rounded-tile p-3 text-left ring-1', d.destinoId === c.id ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark')}>
              <span className="font-semibold">{c.nombre}</span><span className="text-sm font-medium"><CifraTabla monto={c.saldo} /></span>
            </button>
          ))}
        </div>
      )}
      <Input label={motivo?.pideNota ? '¿En qué fue?' : 'Nota (opcional)'} value={d.nota} onChange={(e) => cambiar({ nota: e.target.value })}
        placeholder={motivo?.pideNota ? 'Recibo de luz de noviembre' : 'Boleta, cheque o detalle'} autoComplete="off" maxLength={140} />
    </div>
  );
}

function Fila({ etiqueta, valor, fuerte }: { etiqueta: string; valor: string; fuerte?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-sm font-medium text-muted">{etiqueta}</dt>
      <dd className={cn('tabular whitespace-nowrap text-right font-semibold', fuerte && 'text-2xl tracking-tight')}>{valor}</dd>
    </div>
  );
}

export function PasoConfirmar({ cuenta, destino, d }: { cuenta: CuentaConSaldo; destino?: CuentaConSaldo; d: DatosMovimiento }) {
  if (!d.motivo) return null;
  const despues = saldoDespues(cuenta, d);
  return (
    <dl className="divide-y divide-line rounded-tile bg-light px-4 py-1 ring-1 ring-line">
      <Fila etiqueta="Qué pasó" valor={MOTIVOS[d.motivo].nombre} />
      {d.nota.trim() && <Fila etiqueta="Detalle" valor={d.nota.trim()} />}
      {destino && <Fila etiqueta="Pasa a" valor={destino.nombre} />}
      <Fila etiqueta={d.motivo === 'cuadre_inicial' ? 'Saldo real' : 'Monto'} valor={formatCurrency(leerMonto(d.monto) ?? 0)} fuerte />
      <Fila etiqueta={`${cuenta.nombre} queda en`} valor={despues === null ? '—' : formatCurrency(despues)} />
    </dl>
  );
}
