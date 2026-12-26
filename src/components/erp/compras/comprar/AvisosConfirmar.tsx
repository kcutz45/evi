/**
 * AvisosConfirmar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que hay que ver antes de guardar una compra: entrega
 *            repetida de hoy, lotes por completar y costos fuera de lo
 *            normal, cada uno con su detalle.
 *
 * POR QUÉ EXISTE: Al acortar Compras a dos pasos (ronda 19) se pedía
 *            confirmar costos sin decir cuáles y se perdió el aviso de
 *            entrega repetida (doble inventario y doble pago).
 *
 * DEPENDE DE: lib/repetidos.ts, lib/recepcion.ts, hooks/useRecepcion.ts
 * USADO EN:   components/erp/compras/comprar/PasoConfirmarCompra.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { FormaLineas } from '@/hooks/useRecepcion';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { lotePendiente } from '@/lib/recepcion';
import { horaDe, recibidasHoy } from '@/lib/repetidos';
import type { Producto } from '@/types/catalogo';
import type { Proveedor, Recepcion } from '@/types/compras';

const AVISO = 'flex flex-col gap-1.5 rounded-tile bg-gold-soft px-3 py-2.5 text-sm font-medium text-gold-ink ring-1 ring-gold/60';

export function AvisoRepetida({ recientes, proveedor }: { recientes: Recepcion[] | undefined; proveedor: Proveedor | undefined }) {
  const hoy = recientes && proveedor ? recibidasHoy(recientes, proveedor.id) : [];
  if (hoy.length === 0) return null;
  return (
    <div role="alert" className={AVISO}>
      <p className="font-semibold">Hoy ya recibió de este proveedor. Verifique que no sea la misma entrega.</p>
      <ul className="font-normal">{hoy.map((r) => <li key={r.id}>{r.numero}{horaDe(r.fecha)} · {formatCurrency(r.valor)}</li>)}</ul>
    </div>
  );
}

function cuantosSinLote(forma: FormaLineas, porId: Map<string, Producto>): number {
  const sinLote = (x: Parameters<typeof lotePendiente>[0]) => {
    const p = porId.get(x.productoId);
    return Boolean(p && lotePendiente(x, p));
  };
  return forma.lineas.filter((l) => sinLote(l) || l.bonificaciones.some(sinLote)).length;
}

/** onRevisar: vuelve a Armar con los mismos productos. */
export function AvisoLotes({ forma, porId, onRevisar }: { forma: FormaLineas; porId: Map<string, Producto>; onRevisar?: () => void }) {
  const n = cuantosSinLote(forma, porId);
  if (n === 0) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 rounded-tile bg-light px-3 py-1.5 text-sm text-muted ring-1 ring-line">
      <span>{n === 1 ? '1 producto sin lote ni vencimiento.' : `${n} productos sin lote ni vencimiento.`}</span>
      {onRevisar && <button type="button" onClick={onRevisar} className="inline-flex min-h-11 items-center font-semibold text-primary dark:text-dark lg:min-h-8">Completar ahora</button>}
    </p>
  );
}

interface AvisoCostosProps {
  avisos: { nombre: string; textos: string[] }[];
  confirmado: boolean;
  resaltar: boolean;
  onConfirmar: (ok: boolean) => void;
}

export function AvisoCostos({ avisos, confirmado, resaltar, onConfirmar }: AvisoCostosProps) {
  if (avisos.length === 0) return null;
  return (
    <div className={cn(AVISO, resaltar && !confirmado && 'ring-2 ring-gold-dark')}>
      <p className="font-semibold">Revise estos costos</p>
      <ul className="flex flex-col gap-1 font-normal">
        {avisos.map((a, i) => <li key={`${a.nombre}-${i}`}><b className="font-semibold">{a.nombre}:</b> {a.textos.join(' ')}</li>)}
      </ul>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold lg:min-h-8">
        <input type="checkbox" checked={confirmado} onChange={(e) => onConfirmar(e.target.checked)} className="size-4 accent-primary" />
        Los costos son correctos
      </label>
    </div>
  );
}
