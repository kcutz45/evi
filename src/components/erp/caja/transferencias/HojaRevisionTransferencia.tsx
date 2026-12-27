/**
 * HojaRevisionTransferencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente para revisar una transferencia o depósito:
 *            muestra monto, cliente, origen, cuenta destino, boleta y
 *            quién la anotó, y permite marcar «Sí, llegó» o «No llegó».
 *
 * POR QUÉ EXISTE: Reemplaza el formulario incrustado en cada fila para
 *            que la lista de transferencias sea limpia y compacta en
 *            teléfono, evitando toques accidentales (confirmar no se deshace).
 *
 * DEPENDE DE: components/ui (Hoja, Button, MontoGrande), lib/constants.ts,
 *             lib/dates.ts, lib/formatCurrency.ts, lib/transferencias.ts
 * USADO EN:   components/erp/caja/transferencias/PanelTransferencias.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, X } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { MontoGrande } from '@/components/ui/MontoGrande';
import { cn } from '@/lib/cn';
import { DIAS_AVISO_TRANSFERENCIA, MAX_LARGO_NOTA_TRANSFERENCIA, MOTIVO_MINIMO_NO_LLEGO } from '@/lib/constants';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { comoEntro, deDondeViene, diasEsperando } from '@/lib/transferencias';
import type { ResultadoRevision, TransferenciaEntrante } from '@/types/transferencias';

interface HojaRevisionProps {
  t: TransferenciaEntrante;
  guardando: boolean;
  onGuardar: (resultado: ResultadoRevision, nota: string) => Promise<string | null>;
  onCerrar: () => void;
}

const sinCerrar = () => undefined;

function ResumenDatosTransferencia({ t }: { t: TransferenciaEntrante }) {
  const dias = diasEsperando(t.creadoEn);
  const avisoDias = t.estado === 'por_confirmar' && dias >= DIAS_AVISO_TRANSFERENCIA;
  return (
    <div className="flex flex-col gap-2.5 rounded-card bg-light p-3.5 ring-1 ring-line">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted">Monto por verificar</p>
          <MontoGrande monto={t.monto} className="mt-0.5 text-3xl text-dark" />
        </div>
        {avisoDias && <span className="rounded-full bg-gold-soft px-2.5 py-1 text-xs font-medium text-gold-ink">Esperando {dias} {dias === 1 ? 'día' : 'días'}</span>}
      </div>
      <dl className="divide-y divide-line border-t border-line pt-1 text-xs">
        <div className="flex justify-between gap-3 py-1.5"><dt className="text-muted">Cliente</dt><dd className="truncate text-right font-medium text-dark">{t.cliente ?? 'Sin nombre'}</dd></div>
        <div className="flex justify-between gap-3 py-1.5"><dt className="text-muted">Origen</dt><dd className="text-right font-medium text-dark">{deDondeViene(t)} · {diaDeMarcaGT(t.creadoEn)} {horaGT(t.creadoEn)}</dd></div>
        <div className="flex justify-between gap-3 py-1.5"><dt className="text-muted">Cuenta y boleta</dt><dd className="text-right font-medium text-dark">{comoEntro(t)}</dd></div>
        <div className="flex justify-between gap-3 py-1.5"><dt className="text-muted">Anotó</dt><dd className="text-right text-dark">{t.cobro}</dd></div>
        {t.nota && <div className="py-1.5"><dt className="text-muted">Nota previa</dt><dd className="mt-0.5 text-dark">{t.nota}</dd></div>}
      </dl>
    </div>
  );
}

function SelectorDecision({ t, decision, onElegir }: {
  t: TransferenciaEntrante; decision: ResultadoRevision | null; onElegir: (r: ResultadoRevision) => void;
}) {
  if (t.estado === 'no_llego') {
    return (
      <p className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">
        Antes quedó como «no llegó». Al confirmar abajo pasará a «Sí, llegó».
      </p>
    );
  }
  const btnBase = 'flex min-h-12 items-center justify-center gap-2 rounded-tile px-3 text-sm font-semibold ring-1 transition-colors';
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">¿Qué viste en la app o correo del banco?</span>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" aria-pressed={decision === 'confirmada'} onClick={() => onElegir('confirmada')}
          className={cn(btnBase, decision === 'confirmada' ? 'bg-mint text-mint-ink ring-mint' : 'bg-mint-soft/70 text-mint-ink dark:text-mint-dark ring-mint-dark/25 hover:brightness-95')}>
          <Check size={16} aria-hidden /> Sí, llegó
        </button>
        <button type="button" aria-pressed={decision === 'no_llego'} onClick={() => onElegir('no_llego')}
          className={cn(btnBase, decision === 'no_llego' ? 'bg-gold-soft text-gold-ink ring-2 ring-gold-dark/50' : 'bg-light text-dark ring-line hover:bg-track')}>
          <X size={16} aria-hidden /> No llegó
        </button>
      </div>
    </div>
  );
}

function CampoNotaRevision({ llego, monto, cuenta, nota, invalido, onNota }: {
  llego: boolean; monto: number; cuenta: string; nota: string; invalido: boolean; onNota: (v: string) => void;
}) {
  const idNota = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold text-dark">
        {llego ? `¿Ya aparece ${formatCurrency(monto)} en ${cuenta}? Esto no se puede deshacer.` : `¿No aparece ${formatCurrency(monto)} en ${cuenta}?`}
      </p>
      <label htmlFor={idNota} className="text-xs font-medium text-muted">
        {llego ? 'Nota (opcional): número de autorización, fecha…' : 'Qué viste en el banco (obligatorio)'}
      </label>
      <textarea id={idNota} value={nota} onChange={(e) => onNota(e.target.value)} rows={2}
        maxLength={MAX_LARGO_NOTA_TRANSFERENCIA} aria-invalid={invalido}
        className="resize-y rounded-tile bg-surface px-3 py-2 text-base lg:text-sm text-dark outline-none ring-1 ring-line focus:ring-2 focus:ring-primary" />
    </div>
  );
}

function PieRevision({ decision, guardando, falta, onCancelar }: {
  decision: ResultadoRevision | null; guardando: boolean; falta: boolean; onCancelar: () => void;
}) {
  const llego = decision === 'confirmada';
  const texto = llego ? 'Confirmar que llegó' : decision === 'no_llego' ? 'Marcar que no llegó' : 'Seleccione una opción';
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="ghost" onClick={onCancelar} disabled={guardando}>Cancelar</Button>
      <Button type="submit" variant={llego ? 'mint' : 'primary'} disabled={!decision || guardando || falta}>
        {guardando ? 'Guardando…' : texto}
      </Button>
    </div>
  );
}

export function HojaRevisionTransferencia({ t, guardando, onGuardar, onCerrar }: HojaRevisionProps) {
  const [decision, setDecision] = useState<ResultadoRevision | null>(() => (t.estado === 'no_llego' ? 'confirmada' : null));
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const llego = decision === 'confirmada';
  const falta = decision === 'no_llego' && nota.trim().length < MOTIVO_MINIMO_NO_LLEGO;
  const enviar = async () => {
    if (!decision || guardando || falta) return;
    setError(null);
    const e = await onGuardar(decision, nota);
    if (e) setError(e);
  };

  return (
    <Hoja titulo="Revisar transferencia" subtitulo="Confirmar no mueve dinero: solo deja dicho quién la revisó en el banco."
      onCerrar={guardando ? sinCerrar : onCerrar} onEnviar={() => void enviar()}>
      <ResumenDatosTransferencia t={t} />
      <SelectorDecision t={t} decision={decision} onElegir={(r) => { setDecision(r); setError(null); }} />
      {decision && <CampoNotaRevision llego={llego} monto={t.monto} cuenta={t.cuenta} nota={nota} invalido={error !== null}
        onNota={(v) => { setNota(v); setError(null); }} />}
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">{error}</p>}
      <PieRevision decision={decision} guardando={guardando} falta={falta} onCancelar={onCerrar} />
    </Hoja>
  );
}
