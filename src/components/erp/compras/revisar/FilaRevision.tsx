/**
 * FilaRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto de la entrega: cuánto se compró y cuánto llegó, con su
 *            lote si vence. Lo que no llegó se dice en el mismo renglón.
 *
 * POR QUÉ EXISTE: Se compara con el ticket de papel, de arriba hacia abajo.
 *
 * DEPENDE DE: comprar/FilaCarrito.tsx (CantidadCompra), recepcion/CamposLote.tsx, lib/revisarEntrega.ts
 * USADO EN:   components/erp/compras/revisar/RevisarEntrega.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, X } from 'lucide-react';
import type { FormaRevision } from '@/hooks/useRevisarEntrega';
import { cn } from '@/lib/cn';
import { faltaEnLinea, noLlegoDe, type LineaRevision, type RenglonRevision } from '@/lib/revisarEntrega';
import { CantidadCompra } from '../comprar/FilaCarrito';
import { BOTON_CHIP, CamposLote } from '../recepcion/CamposLote';

export const COLUMNAS_REVISION = 'grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_7rem_10rem]';

const numero = (n: number) => n.toLocaleString('es-GT');

function Lote({ l, r, forma }: { l: LineaRevision; r: RenglonRevision; forma: FormaRevision }) {
  const varios = l.renglones.length > 1;
  const ultimo = l.renglones[l.renglones.length - 1]?.clave === r.clave;
  return (
    <div className="col-span-full flex flex-wrap items-center gap-2">
      <CamposLote lote={r.lote} vence={r.vence} onCambiar={(c) => forma.cambiar(l.linea.id, r.clave, c)} />
      {varios && (
        <button type="button" onClick={() => forma.quitarLote(l.linea.id, r.clave)} aria-label={`Quitar este lote de ${l.nombre}`} className={cn(BOTON_CHIP, 'bg-surface text-muted ring-line hover:text-dark hover:ring-dark')}>
          <X size={14} aria-hidden /> Quitar lote
        </button>
      )}
      {ultimo && (
        <button type="button" onClick={() => forma.otroLote(l.linea.id)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-xs font-semibold text-primary dark:text-dark lg:min-h-9">
          <Plus size={14} aria-hidden /> Otro lote
        </button>
      )}
    </div>
  );
}

function Nota({ l, marcar }: { l: LineaRevision; marcar: boolean }) {
  const falta = faltaEnLinea(l);
  const no = noLlegoDe(l);
  if (falta) return <p role={marcar ? 'alert' : undefined} className="text-xs font-semibold text-gold-ink">{falta}</p>;
  if (no > 0) return <p className="text-xs font-semibold text-gold-ink">{no === l.esperado ? 'No recibido' : `No llegaron ${numero(no)}`}</p>;
  return null;
}

export function FilaRevision({ l, forma }: { l: LineaRevision; forma: FormaRevision }) {
  const falta = faltaEnLinea(l);
  return (
    <li className={cn('grid items-center gap-x-3 gap-y-2 px-4 py-3', COLUMNAS_REVISION, falta && 'bg-gold-soft/50')}>
      {l.renglones.map((r, i) => (
        <div key={r.clave} className="contents">
          <div className="min-w-0">
            {i === 0 ? (
              <>
                <p className="break-words text-sm font-semibold text-dark">{l.nombre}{l.linea.bonificacion && <span className="font-medium text-mint-dark"> · Bonificación</span>}</p>
                <p className="text-xs text-muted sm:hidden">Se esperan {numero(l.esperado)} {l.presentacion}</p>
                <Nota l={l} marcar={forma.marcar} />
              </>
            ) : <p className="text-sm text-muted">Otro lote</p>}
          </div>
          <p className="tabular hidden text-right text-sm text-dark sm:block">{i === 0 && <>{numero(l.esperado)} <span className="text-xs text-muted">{l.presentacion}</span></>}</p>
          <div className="flex justify-end">
            <CantidadCompra nombre={`${l.nombre} que llegó`} valor={r.cantidad} minimo={0} onCantidad={(cantidad) => forma.cambiar(l.linea.id, r.clave, { cantidad })} />
          </div>
          {l.producto?.vence && <Lote l={l} r={r} forma={forma} />}
        </div>
      ))}
    </li>
  );
}
