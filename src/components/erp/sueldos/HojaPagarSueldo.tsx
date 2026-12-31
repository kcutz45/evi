/**
 * HojaPagarSueldo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pagar a un empleado: el día de hoy, los días pendientes o su
 *            quincena o mes, con extra y adelanto por descontar.
 *
 * POR QUÉ EXISTE: Pago por día (dueño, 30-dic-2026): abre con hoy completo, así
 *            pagar el día es elegir la cuenta y confirmar.
 *
 * DEPENDE DE: gastos/CamposGasto.tsx, fondos/SolicitarFondos.tsx, lib/sueldos.ts
 * USADO EN:   ./VentanasSueldos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { SolicitarFondos } from '@/components/erp/fondos/SolicitarFondos';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { fechaCorta } from '@/lib/dates';
import { escribirMonto, formatCurrency } from '@/lib/formatCurrency';
import { textoHoras } from '@/lib/jornadas';
import { cuentaDelPago, diasAnteriores, faltaEnPago, hoyInicial, pagaPorDias, pendienteDe, textoPeriodo } from '@/lib/sueldos';
import type { CuentaGasto } from '@/types/gastos';
import type { Empleado, FormaPagoSueldo } from '@/types/sueldos';
import { AvisoCampo, CampoCuenta } from '../gastos/CamposGasto';
import { Segmentado } from '../Segmentado';

interface HojaPagarSueldoProps {
  e: Empleado;
  hoy: string;
  cuentas: CuentaGasto[];
  cuentaInicial: string;
  enviando: boolean;
  error: string | null;
  sinFondos: boolean;
  onPagar: (f: FormaPagoSueldo) => Promise<boolean>;
  onCambio: () => void;
  onCerrar: () => void;
}

const TITULO = 'text-sm font-semibold text-dark';
const FILA = 'flex min-h-11 items-center gap-3 py-2 text-sm text-dark';
const HOY = [{ valor: '1', texto: 'Día completo' }, { valor: '0.5', texto: 'Medio día' }, { valor: 'no', texto: 'No incluir' }] as const;

type Cambiar = (c: Partial<FormaPagoSueldo>) => void;

function DiasDelPago({ e, f, hoy, cambiar }: { e: Empleado; f: FormaPagoSueldo; hoy: string; cambiar: Cambiar }) {
  const anteriores = diasAnteriores(e, hoy);
  const alternar = (fecha: string) => cambiar({ sinPagar: f.sinPagar.includes(fecha) ? f.sinPagar.filter((x) => x !== fecha) : [...f.sinPagar, fecha] });
  return (
    <>
      {e.forma === 'dia' && !e.diaPagado && (
        <section className="flex flex-col gap-2">
          <h3 className={TITULO}>Hoy</h3>
          <Segmentado etiqueta="Día de hoy" valor={f.hoy ?? 'no'} opciones={[...HOY]} onCambiar={(v) => cambiar({ hoy: v === 'no' ? null : v })} />
        </section>
      )}
      {anteriores.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className={TITULO}>Días pendientes</h3>
          <ul className="divide-y divide-line border-y border-line">
            {anteriores.map((d) => (
              <li key={d.fecha}>
                <label className={`${FILA} cursor-pointer`}>
                  <input type="checkbox" className="size-5 accent-primary" checked={!f.sinPagar.includes(d.fecha)} onChange={() => alternar(d.fecha)} />
                  <span className="flex-1">{fechaCorta(d.fecha, hoy)}{d.minutos ? ` · ${textoHoras(d.minutos)}` : d.parte === '0.5' ? ' · medio día' : ''}</span>
                  <span className="tabular font-medium">{formatCurrency(d.monto)}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Ajustes({ e, f, cambiar }: { e: Empleado; f: FormaPagoSueldo; cambiar: Cambiar }) {
  const adelanto = e.sueldo?.adelanto ?? 0;
  return (
    <>
      {adelanto > 0 && (
        <Input label="Descontar adelanto (Q)" inputMode="decimal" autoComplete="off" placeholder="0.00" hint={`Pendiente ${formatCurrency(adelanto)}`}
          value={f.descuento} onChange={(ev) => cambiar({ descuento: escribirMonto(ev.target.value, f.descuento) })} />
      )}
      <details className="rounded-tile ring-1 ring-line">
        <summary className="flex min-h-11 cursor-pointer items-center px-3.5 text-sm font-medium text-dark">Extra y nota (opcional)</summary>
        <div className="grid gap-3 px-3.5 pb-3.5 sm:grid-cols-2">
          <Input label="Extra (Q)" inputMode="decimal" autoComplete="off" placeholder="0.00" value={f.extra} onChange={(ev) => cambiar({ extra: escribirMonto(ev.target.value, f.extra) })} />
          <Input label="Nota" value={f.nota} maxLength={120} autoComplete="off" placeholder="Horas extra" onChange={(ev) => cambiar({ nota: ev.target.value })} />
        </div>
      </details>
    </>
  );
}

export function HojaPagarSueldo({ e, hoy, cuentas, cuentaInicial, enviando, error, sinFondos, onPagar, onCambio, onCerrar }: HojaPagarSueldoProps) {
  const [f, setF] = useState<FormaPagoSueldo>(() => ({
    cuentaId: cuentaInicial || (cuentas.length === 1 ? cuentas[0]?.id ?? '' : ''), hoy: hoyInicial(e), sinPagar: [], extra: '', descuento: '', nota: '' }));
  const [falta, setFalta] = useState<string | null>(null);
  const cambiar: Cambiar = (c) => { setF((v) => ({ ...v, ...c })); setFalta(null); onCambio(); };
  const cuenta = cuentaDelPago(e, f, hoy);
  const pagar = async () => {
    const que = faltaEnPago(e, f, hoy);
    setFalta(que);
    if (!que && !enviando && await onPagar(f)) onCerrar();
  };
  return (
    <Hoja lateral titulo={`Pagar a ${e.nombre}`} onCerrar={onCerrar} onEnviar={() => void pagar()}
      subtitulo={e.sueldo?.periodo ? `${textoPeriodo(e.sueldo.periodo, hoy)} · ${formatCurrency(pendienteDe(e))}` : undefined}>
      <p className="tabular text-3xl font-semibold tracking-tight text-dark" aria-live="polite">{formatCurrency(Math.max(cuenta.total, 0))}</p>
      {pagaPorDias(e.forma) && <DiasDelPago e={e} f={f} hoy={hoy} cambiar={cambiar} />}
      <CampoCuenta cuentas={cuentas} valor={f.cuentaId} onCambiar={(cuentaId) => cambiar({ cuentaId })} />
      <Ajustes e={e} f={f} cambiar={cambiar} />
      <div className="flex flex-col gap-3 md:mt-auto">
        <AvisoCampo texto={falta ?? error} />
        {sinFondos && <SolicitarFondos cuentaId={f.cuentaId} monto={cuenta.total} motivo="Pago de sueldos" />}
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar pago'}</Button>
      </div>
    </Hoja>
  );
}
