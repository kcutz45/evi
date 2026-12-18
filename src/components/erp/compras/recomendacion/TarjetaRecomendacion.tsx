/**
 * TarjetaRecomendacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta de producto recomendado para comprar (Punto 70):
 *            muestra existencias por lugar, mínimo, ventas de 30 días,
 *            cobertura en días, unidades en ruta, último proveedor/costo,
 *            el motivo claro y la sugerencia editable.
 *
 * POR QUÉ EXISTE: Reemplaza las filas crípticas de «Falta pedir» con un
 *            desglose ordenado y legible para decidir pedidos o compras
 *            directas con criterio real.
 *
 * DEPENDE DE: components/ui/Badge.tsx, lib/formatCurrency.ts,
 *             lib/recomendacionCompras.ts
 * USADO EN:   components/erp/compras/recomendacion/PantallaRecomendacion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Trash2, Truck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency } from '@/lib/formatCurrency';
import { costoLineaRecomendada, type ProductoRecomendado, type UrgenciaRecomendacion } from '@/lib/recomendacionCompras';

interface TarjetaRecomendacionProps {
  item: ProductoRecomendado;
  cantidad: number;
  onCantidad: (valor: number) => void;
  onQuitar: (productoId: string) => void;
}

const URGENCIA: Record<UrgenciaRecomendacion, { texto: string; tone: 'gold' | 'primary' | 'neutral' }> = {
  agotado: { texto: 'Agotado', tone: 'gold' },
  pocos_dias: { texto: 'Pocos días', tone: 'primary' },
  bajo_minimo: { texto: 'Bajo el mínimo', tone: 'neutral' },
};

function Dato({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <div className="min-w-0 rounded-tile bg-light px-3 py-2 ring-1 ring-line">
      <p className="text-xs font-medium text-muted">{etiqueta}</p>
      <p className="tabular mt-0.5 truncate text-sm font-semibold text-dark">{valor}</p>
      {detalle && <p className="truncate text-xs text-muted">{detalle}</p>}
    </div>
  );
}

function PanelSugerencia({ item, cantidad, onCantidad, onQuitar }: TarjetaRecomendacionProps) {
  const subtotal = costoLineaRecomendada(item, cantidad);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted">Sugerido:</span>
          <input type="number" min={1} inputMode="numeric" value={cantidad} aria-label={`Cantidad para ${item.nombre}`}
            onChange={(e) => onCantidad(Math.max(1, Number(e.target.value) || 1))}
            className="tabular h-11 w-20 rounded-tile bg-light px-2.5 text-right text-sm font-semibold text-dark ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-primary lg:h-10" />
          <span className="text-xs font-medium text-muted">{item.presentacionSugerida ?? item.unidadBase}</span>
        </label>
        {item.ultimoCostoPresentacion !== null && (
          <span className="tabular text-xs text-muted">
            a {formatCurrency(item.ultimoCostoPresentacion)} · <strong className="font-semibold text-dark">{formatCurrency(subtotal)}</strong>
          </span>
        )}
      </div>
      <button type="button" onClick={() => onQuitar(item.productoId)} aria-label={`Quitar ${item.nombre}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-xs font-medium text-muted ring-1 ring-line transition-colors hover:bg-track hover:text-dark lg:h-10 lg:min-h-0">
        <Trash2 size={14} aria-hidden /> Quitar
      </button>
    </div>
  );
}

export function TarjetaRecomendacion(props: TarjetaRecomendacionProps) {
  const { item } = props;
  const badge = URGENCIA[item.urgencia];
  const lugares = item.existenciaPorLugar.map((l) => `${l.ubicacion}: ${l.cantidad}`).join(' · ');
  const cobertura = item.diasRestantes === null ? 'Sin ventas recientes' : `Alcanza para ${item.diasRestantes === 0 ? 'menos de 1 día' : `unos ${item.diasRestantes} días`}`;

  return (
    <li className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-card bg-surface p-4 shadow-card ring-1 ring-line md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold leading-snug text-dark">{item.nombre}</p>
          <p className="mt-1 text-xs font-normal text-muted">{item.motivo}</p>
        </div>
        <Badge tone={badge.tone}>{badge.texto}</Badge>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Dato etiqueta="Existencia actual" valor={`${item.existenciaTotal} ${item.unidadBase}`} detalle={`${lugares} · Mín. ${item.minimo}`} />
        <Dato etiqueta="Ventas (30 días)" valor={`${item.ventas30Dias} ${item.unidadBase}`} detalle={cobertura} />
        <Dato etiqueta="En ruta" valor={item.enRuta > 0 ? `${item.enRuta} ${item.unidadBase}` : 'Sin pedidos'}
          detalle={item.enRuta > 0 ? 'Pendiente de recepción' : 'Nada en tránsito'} />
        <Dato etiqueta="Última compra" valor={item.ultimoProveedorNombre ?? 'Sin proveedor'}
          detalle={item.fechaUltimaCompra ? `Fecha: ${item.fechaUltimaCompra}` : 'Sin historial previo'} />
      </div>
      {item.enRuta > 0 && (
        <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
          <Truck size={13} aria-hidden /> Ya vienen {item.enRuta} {item.unidadBase} en ruta; la sugerencia las descuenta.
        </p>
      )}
      <PanelSugerencia {...props} />
    </li>
  );
}
