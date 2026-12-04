/**
 * AsistenteMovimiento.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente para registrar un movimiento en UNA cuenta,
 *            paso a paso: 1. ¿sale, entra u otro? 2. ¿por qué? 3. ¿cuánto?
 *            4. confirmar; y al final «Registraste … correctamente» en la
 *            misma ventana.
 *
 * POR QUÉ EXISTE: Arriba siempre se ve la cuenta y su saldo; cada paso
 *            hace una sola pregunta y lo ya elegido queda como migas para
 *            volver. Los errores (monto de más, falta la nota, servidor) se
 *            ven aquí mismo, sin perder lo escrito.
 *
 * DEPENDE DE: lib/movimientosDinero.ts, ./PasosMovimiento.tsx
 * USADO EN:   components/erp/caja/ListaCuentas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { MarcoHoja } from '@/components/ui/MarcoHoja';
import { formatCurrency } from '@/lib/formatCurrency';
import { faltaEnMovimiento, fraseListo, MOTIVOS, MOVIMIENTO_VACIO, TEXTO_GRUPO, type GrupoMotivo } from '@/lib/movimientosDinero';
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
  tipo: '¿Sale o entra dinero?', motivo: '¿Por qué?', monto: '¿Cuánto fue?', confirmar: 'Revisá y confirmá', listo: '¡Listo!',
};
const NUMERO: Partial<Record<Paso, number>> = { tipo: 1, motivo: 2, monto: 3, confirmar: 4 };
const MIGA = 'rounded-full bg-light px-3 py-1 text-xs font-black text-muted hover:text-dark';

const ATRAS: Partial<Record<Paso, Paso>> = { motivo: 'tipo', monto: 'motivo', confirmar: 'monto' };

interface CabeceraProps {
  cuenta: CuentaConSaldo;
  paso: Paso;
  grupo: GrupoMotivo | null;
  d: DatosMovimiento;
  ir: (p: Paso) => void;
}

// La cuenta y su saldo siempre arriba; lo ya elegido como migas para volver.
function Cabecera({ cuenta, paso, grupo, d, ir }: CabeceraProps) {
  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-sm font-bold text-muted">{cuenta.nombre} · saldo según EVI</p>
          <p className="text-2xl font-black tracking-tight">{formatCurrency(cuenta.saldo)}</p>
        </div>
        {NUMERO[paso] && <p className="rounded-full bg-light px-3 py-1 text-xs font-black text-muted">Paso {NUMERO[paso]} de 4</p>}
      </div>
      {paso !== 'listo' && grupo && paso !== 'tipo' && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Lo que elegiste">
          <button type="button" className={MIGA} onClick={() => ir('tipo')}>{TEXTO_GRUPO[grupo]}</button>
          {d.motivo && paso !== 'motivo' && <button type="button" className={MIGA} onClick={() => ir('motivo')}>{MOTIVOS[d.motivo].nombre}</button>}
        </div>
      )}
    </>
  );
}

interface PieProps {
  paso: Paso;
  enviando: boolean;
  onAtras: () => void;
  onOtro: () => void;
  onCerrar: () => void;
}

function Pie({ paso, enviando, onAtras, onOtro, onCerrar }: PieProps) {
  return (
    <div className="mt-1 flex items-center gap-2">
      {ATRAS[paso] && (
        <button type="button" onClick={onAtras} disabled={enviando}
          className="inline-flex h-12 items-center gap-1 rounded-tile px-3 text-sm font-extrabold text-muted ring-1 ring-line hover:text-dark">
          <ChevronLeft size={16} aria-hidden /> Atrás
        </button>
      )}
      {paso === 'monto' && <Button type="submit" size="lg" fullWidth>Revisar</Button>}
      {paso === 'confirmar' && <Button type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? 'Guardando…' : 'Confirmar movimiento'}</Button>}
      {paso === 'listo' && (
        <>
          <button type="button" onClick={onOtro} className="h-12 flex-none whitespace-nowrap rounded-tile px-4 text-sm font-extrabold text-dark ring-1 ring-line hover:bg-light">Registrar otro</button>
          <Button type="button" size="lg" fullWidth onClick={onCerrar}>Listo</Button>
        </>
      )}
    </div>
  );
}

function Listo({ frase }: { frase: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-tile bg-mint-soft px-4 py-6 text-center text-mint-ink dark:text-mint-dark">
      <CheckCircle2 size={36} aria-hidden />
      <p className="text-lg font-black">{frase}</p>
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
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} clasePanel="max-h-[88dvh]">
      <Cabecera cuenta={cuenta} paso={paso} grupo={grupo} d={d} ir={ir} />

      <h2 id={idTitulo} className="mt-3 text-xl font-black tracking-tight">{PREGUNTA[paso]}</h2>

      <form onSubmit={(e) => void siguiente(e)} noValidate className="mt-3 flex flex-col gap-3">
        {paso === 'tipo' && <PasoTipo onElegir={(g) => { setGrupo(g); if (grupo !== g) cambiar({ motivo: null }); ir('motivo'); }} />}
        {paso === 'motivo' && grupo && <PasoMotivo cuenta={cuenta} grupo={grupo} onElegir={(motivo) => { cambiar({ motivo }); ir('monto'); }} />}
        {paso === 'monto' && <PasoMonto cuenta={cuenta} destinos={destinos} d={d} cambiar={cambiar} />}
        {paso === 'confirmar' && <PasoConfirmar cuenta={cuenta} destino={destino} d={d} />}
        {paso === 'listo' && <Listo frase={fraseListo(cuenta, d, destino)} />}

        {(falta || (paso === 'confirmar' && error)) && (
          <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-bold text-gold-ink">{falta ?? error}</p>
        )}

        <Pie paso={paso} enviando={enviando} onAtras={() => ir(ATRAS[paso] as Paso)} onOtro={otro} onCerrar={onCerrar} />
      </form>
    </MarcoHoja>
  );
}
