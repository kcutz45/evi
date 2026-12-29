/**
 * FilaTransferencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Fila compacta de una transferencia o depósito: cliente,
 *            monto, origen/fecha, boleta corta y estado. Las pendientes
 *            abren HojaRevisionTransferencia al tocarlas; las confirmadas
 *            despliegan su detalle en línea.
 *
 * POR QUÉ EXISTE: En celular evita tarjetas altas con botones repetidos
 *            de «Llegó» / «No recibida» y muestra la lista limpia en 1 fila.
 *
 * DEPENDE DE: lib/transferencias.ts, lib/dates.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/caja/transferencias/PanelTransferencias.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { DIAS_AVISO_TRANSFERENCIA } from '@/lib/constants';
import { diaDeMarcaGT, horaGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { comoEntro, deDondeViene, diasEsperando } from '@/lib/transferencias';
import type { TransferenciaEntrante } from '@/types/transferencias';

const cuando = (marca: string) => `${diaDeMarcaGT(marca)} · ${horaGT(marca)}`;

function Estado({ t }: { t: TransferenciaEntrante }) {
  if (t.estado === 'por_confirmar') {
    const dias = diasEsperando(t.creadoEn);
    if (dias < DIAS_AVISO_TRANSFERENCIA) return null;
    return <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">{dias} d</span>;
  }
  const llego = t.estado === 'confirmada';
  return (
    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', llego ? 'bg-mint-soft text-mint-ink dark:text-mint-dark' : 'bg-gold-soft text-gold-ink')}>
      {llego ? 'Llegó' : 'No recibida'}
    </span>
  );
}

function DetalleTransferencia({ t }: { t: TransferenciaEntrante }) {
  return (
    <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2 text-xs">
      <p className="text-dark">{comoEntro(t)}</p>
      <p className="text-muted">
        Anotó {t.cobro}{t.revisadoEn ? ` · revisó ${t.revisadoPor ?? 'alguien del equipo'}, ${cuando(t.revisadoEn).toLowerCase()}` : ''}
      </p>
      {t.nota && <p className="rounded-tile bg-light px-3 py-1.5 text-dark">{t.nota}</p>}
    </div>
  );
}

interface FilaTransferenciaProps {
  t: TransferenciaEntrante;
  recargando: boolean;
  onRevisarClick: (t: TransferenciaEntrante) => void;
}

export function FilaTransferencia({ t, recargando, onRevisarClick }: FilaTransferenciaProps) {
  const [detalles, setDetalles] = useState(false);
  const revisable = t.estado !== 'confirmada';
  const boleta = t.referencia ? `Boleta ${t.referencia}` : 'Sin boleta';
  const tocar = () => {
    if (revisable) { if (!recargando) onRevisarClick(t); }
    else setDetalles((v) => !v);
  };
  return (
    <li className="rounded-tile bg-surface px-3 py-2 ring-1 ring-line transition-colors hover:bg-light/70 lg:px-4">
      <button type="button" disabled={revisable && recargando} aria-expanded={revisable ? undefined : detalles} onClick={tocar}
        className="flex min-h-11 w-full items-center gap-2.5 text-left outline-none disabled:opacity-60 lg:min-h-10 lg:gap-3">
        <div className="min-w-0 flex-1 lg:flex lg:items-center lg:gap-3">
          <div className="flex min-w-0 items-center gap-1.5 lg:min-w-[13rem] lg:flex-1">
            <span className="truncate text-sm font-semibold text-dark">{t.cliente ?? 'Sin nombre'}</span>
            <Estado t={t} />
          </div>
          <p className="truncate text-xs text-muted lg:w-52 lg:flex-none">{deDondeViene(t)} · {cuando(t.creadoEn)}</p>
          <p className="hidden truncate font-mono text-xs text-muted lg:block lg:w-28 lg:flex-none">{boleta}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={cn('tabular whitespace-nowrap text-sm font-semibold', t.estado === 'no_llego' ? 'text-gold-ink' : 'text-dark')}>
            {formatCurrency(t.monto)}
          </span>
          {revisable ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-light px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-line">
              Revisar <ChevronRight size={13} aria-hidden />
            </span>
          ) : (
            <ChevronDown size={15} className={cn('text-muted transition-transform', detalles && 'rotate-180')} aria-hidden />
          )}
        </div>
      </button>
      {!revisable && detalles && <DetalleTransferencia t={t} />}
    </li>
  );
}
