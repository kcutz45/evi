/**
 * AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente paso a paso para registrar un movimiento
 *            en una cuenta (tipo, concepto, monto, confirmación) con
 *            comprobante final alineado a la izquierda por prioridad.
 *
 * POR QUÉ EXISTE: Cada paso hace una sola pregunta y al confirmar
 *            muestra un comprobante estructurado (monto, origen/destino,
 *            concepto y nuevo saldo) siguiendo la jerarquía visual del ERP.
 *
 * DEPENDE DE: lib/movimientosDinero.ts, ./PasosMovimiento.tsx, MontoGrande
 * USADO EN:   components/erp/caja/ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { MarcoHoja } from '@/components/ui/MarcoHoja';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnMovimiento, MOTIVOS, MOVIMIENTO_VACIO, TEXTO_GRUPO, type GrupoMotivo } from '@/lib/movimientosDinero';
import type { CuentaConSaldo, DatosMovimiento } from '@/types/facturas';
import { PasoConfirmar, PasoMonto, PasoMotivo, PasoTipo } from './PasosMovimiento';

interface AsistenteMovimientoProps {
  cuenta: CuentaConSaldo;
  destinos: CuentaConSaldo[];
  enviando: boolean;
  error: string | null;
  onGuardar: (d: DatosMovimiento) => Promise<boolean>;
  onCerrar: () => void;
}

type Paso = 'tipo' | 'motivo' | 'monto' | 'confirmar' | 'listo';

const PREGUNTA: Record<Paso, string> = {
  tipo: 'Tipo de movimiento',
  motivo: 'Concepto del movimiento',
  monto: 'Monto y detalle',
  confirmar: 'Confirmar movimiento',
  listo: 'Movimiento registrado',
};
const NUMERO: Partial<Record<Paso, number>> = { tipo: 1, motivo: 2, monto: 3, confirmar: 4 };
const MIGA = 'inline-flex min-h-11 items-center rounded-full bg-light px-3.5 text-xs font-medium text-muted hover:text-dark lg:min-h-0 lg:px-3 lg:py-1';
const ATRAS: Partial<Record<Paso, Paso>> = { motivo: 'tipo', monto: 'motivo', confirmar: 'monto' };

function Cabecera({ cuenta, paso, grupo, d, ir }: {
  cuenta: CuentaConSaldo; paso: Paso; grupo: GrupoMotivo | null; d: DatosMovimiento; ir: (p: Paso) => void;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-xs font-medium text-muted">{cuenta.nombre} · saldo actual</p>
          <p className="tabular text-2xl font-semibold tracking-tight text-dark">{formatCurrency(cuenta.saldo)}</p>
        </div>
        {NUMERO[paso] && <p className="rounded-full bg-light px-3 py-1 text-xs font-medium text-muted">Paso {NUMERO[paso]} de 4</p>}
      </div>
      {grupo && paso !== 'tipo' && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Selección previa">
          <button type="button" className={MIGA} onClick={() => ir('tipo')}>{TEXTO_GRUPO[grupo]}</button>
          {d.motivo && paso !== 'motivo' && <button type="button" className={MIGA} onClick={() => ir('motivo')}>{MOTIVOS[d.motivo].nombre}</button>}
        </div>
      )}
    </>
  );
}

function ComprobanteListo({ cuenta, d, destino }: { cuenta: CuentaConSaldo; d: DatosMovimiento; destino?: CuentaConSaldo }) {
  const monto = leerMonto(d.monto) ?? 0;
  const concepto = d.motivo ? MOTIVOS[d.motivo].nombre : 'Movimiento';
  const esTraslado = d.motivo === 'traslado';
  return (
    <div className="flex flex-col gap-3.5 text-left">
      <div className="rounded-card bg-mint-soft px-4 py-3.5 text-mint-dark ring-1 ring-mint-dark/20">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <CheckCircle2 size={15} strokeWidth={2} aria-hidden /> {concepto}
        </span>
        <MontoGrande monto={monto} className="mt-1 text-3xl" />
      </div>
      <dl className="divide-y divide-line rounded-tile bg-light px-3.5 py-1 text-sm ring-1 ring-line">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-xs font-medium text-muted">{esTraslado ? 'Cuenta origen' : 'Cuenta'}</dt>
          <dd className="truncate text-right text-xs font-semibold text-dark">{cuenta.nombre}</dd>
        </div>
        {esTraslado && destino && (
          <div className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-xs font-medium text-muted">Cuenta destino</dt>
            <dd className="truncate text-right text-xs font-semibold text-dark">{destino.nombre}</dd>
          </div>
        )}
        {d.nota.trim() && (
          <div className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-xs font-medium text-muted">Nota</dt>
            <dd className="truncate text-right text-xs text-dark">{d.nota.trim()}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-xs font-medium text-muted">Nuevo saldo en {cuenta.nombre}</dt>
          <dd className="tabular whitespace-nowrap text-sm font-semibold text-dark">{formatCurrency(cuenta.saldo)}</dd>
        </div>
      </dl>
    </div>
  );
}

function Pie({ paso, enviando, onAtras, onOtro, onCerrar }: {
  paso: Paso; enviando: boolean; onAtras: () => void; onOtro: () => void; onCerrar: () => void;
}) {
  return (
    <div className="mt-1 flex items-center gap-2">
      {ATRAS[paso] && (
        <button type="button" onClick={onAtras} disabled={enviando}
          className="inline-flex h-11 items-center gap-1 rounded-tile px-3 text-sm font-medium text-muted ring-1 ring-line hover:text-dark">
          <ChevronLeft size={16} aria-hidden /> Atrás
        </button>
      )}
      {paso === 'monto' && <Button type="submit" size="lg" fullWidth>Revisar</Button>}
      {paso === 'confirmar' && <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Confirmar movimiento'}</Button>}
      {paso === 'listo' && (
        <>
          <Button type="button" variant="soft" size="lg" onClick={onOtro}>Registrar otro</Button>
          <Button type="button" variant="primary" size="lg" fullWidth onClick={onCerrar} autoFocus>Listo</Button>
        </>
      )}
    </div>
  );
}

export function AsistenteMovimiento({ cuenta, destinos, enviando, error, onGuardar, onCerrar }: AsistenteMovimientoProps) {
  const idTitulo = useId();
  const [paso, setPaso] = useState<Paso>('tipo');
  const [grupo, setGrupo] = useState<GrupoMotivo | null>(null);
  const [d, setD] = useState<DatosMovimiento>(MOVIMIENTO_VACIO);
  const [falta, setFalta] = useState<string | null>(null);
  const destino = destinos.find((c) => c.id === d.destinoId);
  const cambiar = (c: Partial<DatosMovimiento>) => { setD((v) => ({ ...v, ...c })); setFalta(null); };
  const ir = (p: Paso) => { setPaso(p); setFalta(null); };

  const siguiente = async (e?: FormEvent) => {
    e?.preventDefault();
    if (paso === 'monto') {
      const f = faltaEnMovimiento(cuenta, d);
      if (f) { setFalta(f); return; }
      ir('confirmar');
    } else if (paso === 'confirmar' && !enviando && await onGuardar(d)) {
      ir('listo');
    }
  };
  const otro = () => { setD(MOVIMIENTO_VACIO); setGrupo(null); ir('tipo'); };

  return (
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} clasePanel="max-h-[88%] md:max-h-full">
      {paso !== 'listo' && <Cabecera cuenta={cuenta} paso={paso} grupo={grupo} d={d} ir={ir} />}
      <h2 id={idTitulo} className={paso === 'listo' ? 'text-lg font-semibold tracking-tight text-dark' : 'mt-3 text-lg font-semibold tracking-tight text-dark'}>
        {PREGUNTA[paso]}
      </h2>
      <form onSubmit={(e) => void siguiente(e)} noValidate className="mt-3 flex flex-col gap-3.5">
        {paso === 'tipo' && <PasoTipo onElegir={(g) => { setGrupo(g); if (grupo !== g) cambiar({ motivo: null }); ir('motivo'); }} />}
        {paso === 'motivo' && grupo && <PasoMotivo cuenta={cuenta} grupo={grupo} onElegir={(motivo) => { cambiar({ motivo }); ir('monto'); }} />}
        {paso === 'monto' && <PasoMonto cuenta={cuenta} destinos={destinos} d={d} cambiar={cambiar} />}
        {paso === 'confirmar' && <PasoConfirmar cuenta={cuenta} destino={destino} d={d} />}
        {paso === 'listo' && <ComprobanteListo cuenta={cuenta} d={d} destino={destino} />}
        {(falta || (paso === 'confirmar' && error)) && (
          <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{falta ?? error}</p>
        )}
        <Pie paso={paso} enviando={enviando} onAtras={() => ir(ATRAS[paso] as Paso)} onOtro={otro} onCerrar={onCerrar} />
      </form>
    </MarcoHoja>
  );
}
