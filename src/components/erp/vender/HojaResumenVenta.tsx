/**
 * HojaResumenVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Vista limpia para revisar el pedido con el cliente con
 *            lujo de detalles (combos, presentaciones, sabores, precios
 *            unitarios y total de unidades) y casillas de chequeo local.
 *
 * POR QUÉ EXISTE: A veces el cliente pide confirmar línea por línea lo
 *            que anotó el vendedor (en persona o copiando el texto para
 *            WhatsApp) antes de pagar. Se abre con F7 o desde el mini-resumen.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, Button.tsx, lib/resumenVenta.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Banknote, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoParaCopiar, type ItemResumen, type ResumenPedido } from '@/lib/resumenVenta';
import { RenglonesVenta } from './RenglonesVenta';

interface HojaResumenVentaProps {
  resumen: ResumenPedido;
  total: number;
  puedeCobrar: boolean;
  onCobrar: () => void;
  onVaciar?: () => void;
  onCerrar: () => void;
}

function VaciarCarrito({ onVaciar }: { onVaciar: () => void }) {
  const [seguro, setSeguro] = useState(false);
  if (!seguro) {
    return (
      <button type="button" onClick={() => setSeguro(true)}
        className="inline-flex min-h-11 items-center rounded-tile px-3 text-xs font-medium text-muted hover:text-dark lg:min-h-0">
        Vaciar carrito
      </button>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs font-medium text-dark">
      ¿Vaciar?
      <button type="button" onClick={() => { onVaciar(); setSeguro(false); }}
        className="inline-flex min-h-11 items-center rounded-tile bg-gold-soft px-3 font-medium text-gold-ink ring-1 ring-gold-dark/25 lg:min-h-8">
        Sí
      </button>
      <button type="button" onClick={() => setSeguro(false)}
        className="inline-flex min-h-11 items-center rounded-tile px-3 text-muted hover:text-dark lg:min-h-8">
        No
      </button>
    </span>
  );
}

function FilaChequeo({ item, marcado, onAlternar }: { item: ItemResumen; marcado: boolean; onAlternar: () => void }) {
  return (
    <li>
      <button type="button" onClick={onAlternar} aria-pressed={marcado}
        className={cn(
          'flex min-h-[52px] w-full items-start gap-3 rounded-tile px-3 py-2.5 text-left ring-1 transition-colors',
          marcado ? 'bg-light opacity-65 ring-line' : 'bg-surface ring-line hover:bg-light',
        )}>
        <span className={cn(
          'mt-0.5 grid size-5 flex-none place-items-center rounded-[6px] ring-1 transition-colors',
          marcado ? 'bg-mint text-mint-ink ring-mint' : 'bg-light text-transparent ring-line',
        )}>
          <Check size={13} strokeWidth={2.5} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-sm font-semibold text-dark', marcado && 'line-through')}>{item.titulo}</span>
          <span className="tabular block text-xs text-muted">{item.subtitulo}</span>
          {item.renglones && <span className="block text-sm text-dark"><RenglonesVenta renglones={item.renglones} /></span>}
          {item.detalles.map((d, i) => (
            <span key={i} className="mt-0.5 block text-xs text-muted">{d}</span>
          ))}
          {item.tomar && <span className="mt-0.5 block break-words text-xs font-medium text-dark">{item.tomar}</span>}
        </span>
        {!item.renglones && (
          <span className="tabular flex-none text-sm font-semibold text-dark">
            {item.monto !== null ? formatCurrency(item.monto) : 'Sin precio'}
          </span>
        )}
      </button>
    </li>
  );
}

export function HojaResumenVenta({ resumen, total, puedeCobrar, onCobrar, onVaciar, onCerrar }: HojaResumenVentaProps) {
  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  const [copiado, setCopiado] = useState(false);

  const alternar = (id: string) => setMarcados((prev) => ({ ...prev, [id]: !prev[id] }));
  const revisados = resumen.items.filter((it) => marcados[it.id]).length;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoParaCopiar(resumen, total));
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch { /* sin portapapeles */ }
  };

  return (
    <Hoja amplia titulo="Carrito del pedido"
      subtitulo="Revise cada producto antes de cobrar." onCerrar={onCerrar}>
      <ul className="flex flex-col gap-2 p-0.5">
        {resumen.items.map((it) => (
          <FilaChequeo key={it.id} item={it} marcado={Boolean(marcados[it.id])} onAlternar={() => alternar(it.id)} />
        ))}
      </ul>
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <div>
          <p className="tabular text-xs text-muted">
            {resumen.items.length} {resumen.items.length === 1 ? 'línea' : 'líneas'} · {resumen.totalUnidades.toLocaleString('en-US')} unidades · {revisados}/{resumen.items.length} revisadas
          </p>
          <p className="tabular mt-0.5 text-xl font-semibold text-dark">Total {formatCurrency(total)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onVaciar && <VaciarCarrito onVaciar={onVaciar} />}
          <Button variant="soft" icon={copiado ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />} onClick={() => void copiar()}>
            {copiado ? 'Copiado' : 'Copiar resumen'}
          </Button>
          <Button variant="ghost" onClick={onCerrar}>Seguir editando</Button>
          <Button variant="mint" icon={<Banknote size={16} aria-hidden />} disabled={!puedeCobrar}
            onClick={() => { onCerrar(); onCobrar(); }}>Cobrar</Button>
        </div>
      </div>
    </Hoja>
  );
}
