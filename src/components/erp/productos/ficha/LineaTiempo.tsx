/**
 * LineaTiempo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Línea de tiempo del producto por mes: comprado, costo y
 *            vendido, con lo que se vende al mes y para cuánto alcanza.
 *
 * POR QUÉ EXISTE: Pedido del dueño (31-dic-2026): quien compra decide con
 *            esto cuánto pedir y si el costo subió.
 *
 * DEPENDE DE: hooks/useHistorialProducto.ts, lib/lineaTiempo.ts
 * USADO EN:   components/erp/productos/ficha/ComprasFicha.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Badge } from '@/components/ui/Badge';
import { useLineaTiempo } from '@/hooks/useHistorialProducto';
import { etiquetaDeMes } from '@/lib/dates';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { totalFicha } from '@/lib/fichaCosto';
import { variantesDe } from '@/lib/fichaResumen';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones } from '@/lib/inventario';
import { alcanzaPara, armarLinea, ventaPorMes, type MesLinea } from '@/lib/lineaTiempo';
import type { CompraProducto } from '@/types/historialProducto';
import type { FichaProducto } from '@/types/precios';
import { EstadoErp } from '../../EstadoErp';
import { TARJETA_FICHA } from './estilosFicha';

const COLUMNAS = 'grid grid-cols-3 items-start gap-x-3 sm:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]';

function Ritmo({ ficha, porMes }: { ficha: FichaProducto; porMes: number | null }) {
  const conExistencias = useVeExistencias();
  if (porMes === null || porMes <= 0) return null;
  const hay = totalFicha(ficha);
  return (
    <p className="text-sm text-muted">
      Se vende <b className="font-semibold text-dark">{enPresentaciones(Math.max(1, Math.round(porMes)), ficha.producto)}</b> al mes.{' '}
      {conExistencias && (hay > 0 ? <>La existencia alcanza para <b className="font-semibold text-dark">{alcanzaPara(hay, porMes)}</b>.</> : 'No hay existencia.')}
    </p>
  );
}

function Mes({ m, ficha, base }: { m: MesLinea; ficha: FichaProducto; base: string }) {
  const cantidad = (n: number) => (n > 0 ? enPresentaciones(n, ficha.producto) : '—');
  return (
    <li className={`${COLUMNAS} py-2.5 text-sm`}>
      <span className="col-span-3 font-semibold sm:col-span-1">{etiquetaDeMes(m.mes)}</span>
      <span><span className="block text-xs text-muted sm:hidden">Comprado</span>{cantidad(m.comprado)}</span>
      <span>
        <span className="block text-xs text-muted sm:hidden">Costo / {base}</span>
        <span className="tabular font-semibold">{m.costo === null ? '—' : formatCurrency(m.costo)}</span>
        {m.cambio !== 0 && <span className="mt-0.5 block"><Badge tone={m.cambio > 0 ? 'gold' : 'mint'}>{m.cambio > 0 ? 'Subió' : 'Bajó'} {formatCurrency(Math.abs(m.cambio))}</Badge></span>}
      </span>
      <span><span className="block text-xs text-muted sm:hidden">Vendido</span>{cantidad(m.vendido)}</span>
    </li>
  );
}

export function LineaTiempo({ companyId, ficha, compras, base }: { companyId: string; ficha: FichaProducto; compras: CompraProducto[]; base: string }) {
  const l = useLineaTiempo(companyId, variantesDe(ficha));
  if (l.error) return <EstadoErp tipo="error" titulo="No fue posible cargar la línea de tiempo" mensaje={l.error} onReintentar={l.recargar} />;
  if (l.isLoading || l.data.length === 0) return null;
  return (
    <section className={TARJETA_FICHA} aria-label="Línea de tiempo">
      <h2 className="font-semibold">Línea de tiempo <span className="text-sm font-normal text-muted">· últimos 12 meses</span></h2>
      <Ritmo ficha={ficha} porMes={ventaPorMes(l.data)} />
      <div aria-hidden className={`${COLUMNAS} hidden text-xs font-medium text-muted sm:grid`}>
        <span>Mes</span><span>Comprado</span><span>Costo por {base}</span><span>Vendido</span>
      </div>
      <ol className="flex flex-col divide-y divide-line">{armarLinea(l.data, compras).map((m) => <Mes key={m.mes} m={m} ficha={ficha} base={base} />)}</ol>
    </section>
  );
}
