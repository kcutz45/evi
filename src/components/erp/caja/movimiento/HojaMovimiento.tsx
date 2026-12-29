/**
 * HojaMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar un ingreso, un egreso o una transferencia de una cuenta, en un solo panel.
 *
 * POR QUÉ EXISTE: Reemplaza al asistente de 4 ventanas: repetía el saldo y escondía las opciones (dueño, 29-dic-2026).
 *
 * DEPENDE DE: CamposMovimiento, lib/movimientosDinero.ts, ui/Hoja.tsx
 * USADO EN:   components/erp/caja/ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { Input } from '@/components/ui/Input';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnMovimiento, MOTIVOS, motivosPara, MOVIMIENTO_VACIO, TEXTO_GRUPO, type GrupoMotivo } from '@/lib/movimientosDinero';
import type { CuentaConSaldo, DatosMovimiento } from '@/types/facturas';
import { APARECE_CHECK } from '../../movimiento';
import { Segmentado } from '../../Segmentado';
import { Concepto, Destino, Monto, SaldoResultante, TipoGasto } from './CamposMovimiento';

interface HojaMovimientoProps {
  cuenta: CuentaConSaldo;
  destinos: CuentaConSaldo[];
  enviando: boolean;
  error: string | null;
  onGuardar: (d: DatosMovimiento) => Promise<boolean>;
  onCerrar: () => void;
}

const TIPOS = (['entra', 'sale', 'otro'] as const).map((g) => ({ valor: g, texto: TEXTO_GRUPO[g] }));
const conMotivo = (g: GrupoMotivo, d: DatosMovimiento): DatosMovimiento => ({ ...d, motivo: g === 'otro' ? 'traslado' : null, destinoId: '', gasto: '' });

// El botón dice qué se registra: «Registrar ingreso de Q500.00».
function textoBoton(g: GrupoMotivo, d: DatosMovimiento): string {
  const monto = leerMonto(d.monto);
  if (d.motivo === 'cuadre_inicial') return 'Registrar saldo inicial';
  return `Registrar ${TEXTO_GRUPO[g].toLowerCase()}${monto ? ` de ${formatCurrency(monto)}` : ''}`;
}

function Registrado({ cuenta, d, destino, onOtro, onCerrar }: { cuenta: CuentaConSaldo; d: DatosMovimiento; destino?: CuentaConSaldo; onOtro: () => void; onCerrar: () => void }) {
  return (
    <>
      <div role="status" className="flex flex-col items-center gap-1 py-4 text-center">
        <span className={`mb-2 grid size-14 place-items-center rounded-full bg-mint text-mint-ink ${APARECE_CHECK}`}><Check size={28} strokeWidth={2.5} aria-hidden /></span>
        <p className="tabular text-3xl font-semibold tracking-tight text-dark">{formatCurrency(leerMonto(d.monto) ?? 0)}</p>
        <p className="text-sm text-muted">{d.gasto || (d.motivo && MOTIVOS[d.motivo].nombre)}{destino && ` a ${destino.nombre}`}</p>
      </div>
      <p className="flex items-baseline justify-between gap-3 border-t border-line pt-3.5 text-sm text-muted">Saldo en {cuenta.nombre}<span className="tabular text-base font-semibold text-dark">{formatCurrency(cuenta.saldo)}</span></p>
      <div className="flex gap-2 md:mt-auto">
        <Button type="button" variant="soft" size="lg" className="flex-none whitespace-nowrap" onClick={onOtro}>Registrar otro</Button>
        <Button type="button" variant="primary" size="lg" fullWidth onClick={onCerrar}>Finalizar</Button>
      </div>
    </>
  );
}

export function HojaMovimiento({ cuenta, destinos, enviando, error, onGuardar, onCerrar }: HojaMovimientoProps) {
  const [grupo, setGrupo] = useState<GrupoMotivo>('entra');
  const [d, setD] = useState<DatosMovimiento>(MOVIMIENTO_VACIO);
  const [falta, setFalta] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const cambiar = (c: Partial<DatosMovimiento>) => { setD((v) => ({ ...v, ...c })); setFalta(null); };
  const elegirGrupo = (g: GrupoMotivo) => { setGrupo(g); setD(conMotivo(g, d)); setFalta(null); };
  const guardar = async () => {
    const f = faltaEnMovimiento(cuenta, d);
    setFalta(f);
    if (!f && !enviando && await onGuardar(d)) setListo(true);
  };
  if (listo) {
    const otro = () => { setD(conMotivo(grupo, MOVIMIENTO_VACIO)); setListo(false); };
    return <Hoja lateral sinEntrada titulo="Movimiento registrado" onCerrar={onCerrar}><Registrado cuenta={cuenta} d={d} destino={destinos.find((c) => c.id === d.destinoId)} onOtro={otro} onCerrar={onCerrar} /></Hoja>;
  }
  const campos = { d, cambiar };
  return (
    <Hoja lateral titulo="Registrar movimiento" subtitulo={cuenta.nombre} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <Segmentado etiqueta="Tipo de movimiento" opciones={TIPOS} valor={grupo} onCambiar={elegirGrupo} />
      <Monto {...campos} />
      {grupo === 'otro' ? <Destino destinos={destinos} {...campos} /> : <Concepto motivos={motivosPara(cuenta).filter((m) => MOTIVOS[m].grupo === grupo)} {...campos} />}
      {d.motivo === 'gasto_operativo' && <TipoGasto {...campos} />}
      <Input label="Detalle o referencia (opcional)" value={d.nota} onChange={(e) => cambiar({ nota: e.target.value })} autoComplete="off" maxLength={110} />
      <div className="flex flex-col gap-3.5 md:mt-auto">
        <SaldoResultante cuenta={cuenta} d={d} />
        {(falta ?? error) && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{falta ?? error}</p>}
        <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : textoBoton(grupo, d)}</Button>
      </div>
    </Hoja>
  );
}
