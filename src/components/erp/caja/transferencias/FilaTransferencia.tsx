/**
 * FilaTransferencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Fila compacta y desplegable de una transferencia o depósito:
 *            monto, cliente, origen, fecha, referencia corta y botones
 *            «Llegó» / «No llegó»; al tocar muestra banco, cuenta y nota.
 *
 * POR QUÉ EXISTE: En una sola columna comprimida permite revisar muchas
 *            transferencias sin perderse, abriendo los detalles solo en
 *            la fila elegida.
 *
 * DEPENDE DE: lib/transferencias.ts, lib/dates.ts, lib/formatCurrency.ts,
 *             RevisionEnLinea.tsx
 * USADO EN:   components/erp/caja/transferencias/PanelTransferencias.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, ChevronDown, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { DIAS_AVISO_TRANSFERENCIA } from '@/lib/constants';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { comoEntro, deDondeViene, diasEsperando } from '@/lib/transferencias';
import type { ResultadoRevision, TransferenciaEntrante } from '@/types/transferencias';
import { RevisionEnLinea } from './RevisionEnLinea';

const BTN = 'inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-xs font-medium transition-colors md:h-9 md:min-h-0';
const BTN_LLEGO = cn(BTN, 'bg-mint-soft text-mint-ink ring-1 ring-mint-dark/25 hover:brightness-95');
const BTN_NO = cn(BTN, 'bg-gold-soft text-gold-ink ring-1 ring-gold-dark/25 hover:bg-gold/25');
const cuando = (marca: string) => `${diaDeMarcaGT(marca)} · ${horaGT(marca)}`;

function Estado({ t }: { t: TransferenciaEntrante }) {
  if (t.estado === 'por_confirmar') {
    const dias = diasEsperando(t.creadoEn);
    if (dias < DIAS_AVISO_TRANSFERENCIA) return null;
    return <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">Esperando {dias} {dias === 1 ? 'día' : 'días'}</span>;
  }
  const llego = t.estado === 'confirmada';
  return (
    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', llego ? 'bg-mint-soft text-mint-ink' : 'bg-gold-soft text-gold-ink')}>
      {llego ? 'Llegó' : 'No llegó'}
    </span>
  );
}

function Botones({ t, onAbrir }: { t: TransferenciaEntrante; onAbrir: (r: ResultadoRevision) => void }) {
  const de = `${formatCurrency(t.monto)} de ${t.cliente ?? 'sin nombre'}`;
  return (
    <div className="flex shrink-0 items-center justify-end gap-1.5">
      {t.estado === 'por_confirmar' && (
        <button type="button" className={BTN_NO} onClick={() => onAbrir('no_llego')} aria-label={`No llegó ${de}`}>
          <X size={14} aria-hidden /> No llegó
        </button>
      )}
      <button type="button" className={BTN_LLEGO} onClick={() => onAbrir('confirmada')} aria-label={`Llegó ${de}`}>
        <Check size={14} aria-hidden /> {t.estado === 'no_llego' ? 'Sí llegó' : 'Llegó'}
      </button>
    </div>
  );
}

function DetalleTransferencia({ t, revisada }: { t: TransferenciaEntrante; revisada: boolean }) {
  return (
    <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2 text-xs">
      <p className="text-dark">{comoEntro(t)}</p>
      <p className="text-muted">
        Anotó {t.cobro}{revisada && t.revisadoEn ? ` · revisó ${t.revisadoPor ?? 'alguien del equipo'}, ${cuando(t.revisadoEn).toLowerCase()}` : ''}
      </p>
      {t.nota && <p className="rounded-tile bg-light px-3 py-1.5 text-dark">{t.nota}</p>}
    </div>
  );
}

interface FilaTransferenciaProps {
  t: TransferenciaEntrante;
  guardando: boolean;
  /** Mientras llega la lista nueva no se muestran los botones (evita revisar dos veces). */
  recargando: boolean;
  onRevisar: (resultado: ResultadoRevision, nota: string) => Promise<string | null>;
}

export function FilaTransferencia({ t, guardando, recargando, onRevisar }: FilaTransferenciaProps) {
  const [abierta, setAbierta] = useState<ResultadoRevision | null>(null);
  const [detalles, setDetalles] = useState(false);
  const filaRef = useRef<HTMLLIElement>(null);
  const cerrar = () => { setAbierta(null); window.setTimeout(() => filaRef.current?.focus()); };
  const guardar = async (nota: string) => {
    if (!abierta) return null;
    const e = await onRevisar(abierta, nota);
    if (!e) cerrar();
    return e;
  };
  const revisada = t.estado !== 'por_confirmar';
  const boleta = t.referencia ? `Boleta ${t.referencia}` : 'Sin boleta';
  return (
    <li ref={filaRef} tabIndex={-1} className="rounded-tile bg-surface px-3 py-2.5 ring-1 ring-line outline-none focus-visible:ring-2 focus-visible:ring-primary lg:px-4 lg:py-2">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <button type="button" aria-expanded={detalles} onClick={() => setDetalles((v) => !v)}
          className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-0.5 text-left focus-visible:outline-none lg:min-h-0 lg:flex-row lg:items-center lg:gap-3">
          <div className="flex w-full items-center justify-between gap-2 lg:contents">
            <span className="flex min-w-0 items-center gap-1.5 lg:min-w-[13rem] lg:flex-1">
              <ChevronDown size={14} className={cn('shrink-0 text-muted transition-transform', detalles && 'rotate-180')} aria-hidden />
              <span className="truncate text-sm font-semibold text-dark">{t.cliente ?? 'Sin nombre'}</span>
              <Estado t={t} />
            </span>
            <span className={cn('tabular shrink-0 whitespace-nowrap text-base font-semibold lg:w-24 lg:text-right lg:text-sm', t.estado === 'no_llego' ? 'text-gold-ink' : 'text-dark')}>
              {formatCurrency(t.monto)}
            </span>
          </div>
          <span className="truncate pl-5 text-xs text-muted lg:w-52 lg:flex-none lg:pl-0">{deDondeViene(t)} · {cuando(t.creadoEn)}</span>
          <span className="truncate pl-5 font-mono text-xs text-muted lg:w-28 lg:flex-none lg:pl-0">{boleta}</span>
        </button>
        {!abierta && t.estado !== 'confirmada' && !recargando && <Botones t={t} onAbrir={setAbierta} />}
      </div>
      {detalles && <DetalleTransferencia t={t} revisada={revisada} />}
      {abierta && <RevisionEnLinea resultado={abierta} monto={t.monto} cuenta={t.cuenta} guardando={guardando} onGuardar={guardar} onCancelar={cerrar} />}
    </li>
  );
}
