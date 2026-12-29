/**
 * LineaTicketCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto de la compra, editable: cantidad, qué es, costo y subtotal; debajo, notas.
 *
 * POR QUÉ EXISTE: El dueño no entendía qué estaba comprando (29-dic-2026): se ve como la venta, en columnas y con espacio.
 *
 * DEPENDE DE: QueSeCompra, OpcionesLinea, CostosLinea, CotizarLinea, lib/carritoCompra.ts
 * USADO EN:   ProductosCompra
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, Gift, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import type { Cotizar } from '@/hooks/useCotizar';
import type { FormaLineas } from '@/hooks/useRecepcion';
import { totalDelGrupo, type GrupoLineas } from '@/lib/carritoCompra';
import { cn } from '@/lib/cn';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { lotePendiente, presentacionDe, subtotalRecepcion, totalRecepcion } from '@/lib/recepcion';
import { conSabores, nombreConSabor } from '@/lib/sabores';
import type { CostoProveedor } from '@/services/erp/costoPapelService';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { CifraTabla } from '../../CifraTabla';
import { useAlPedir } from '../recepcion/modoLineas';
import { CostosLinea } from './CostosLinea';
import { CotizadoPorOtros } from './CotizarLinea';
import { CantidadCompra } from './FilaCarrito';
import { OpcionesLinea } from './OpcionesLinea';
import { QueSeCompra } from './QueSeCompra';

export type FormaTicket = FormaLineas & { proveedorId: string; falta: string | null };

interface LineaTicketCompraProps {
  grupo: GrupoLineas;
  producto: Producto;
  productos: Producto[];
  forma: FormaTicket;
  precios: CostoProveedor[] | null;
  cotizar: Cotizar;
}

type RenglonProps = Omit<LineaTicketCompraProps, 'grupo'> & { l: LineaRecepcion; lineas: LineaRecepcion[] };

// Cantidad · Producto · Costo · Total · Quitar, como en Vender.
export const COLUMNAS_COMPRA = 'xl:grid xl:grid-cols-[8rem_minmax(0,1fr)_7.5rem_5.5rem_2.25rem] xl:gap-x-3 2xl:grid-cols-[8rem_minmax(0,1fr)_8.5rem_7rem_2.25rem] 2xl:gap-x-5';

// En teléfono y tableta: qué es y su subtotal arriba; cantidad, costo y quitar abajo.
function Fila(p: RenglonProps & { primera: boolean }) {
  const { l, producto, forma } = p;
  const nombre = nombreConSabor(producto, l.varianteId);
  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2', COLUMNAS_COMPRA)}>
      <div className="flex min-w-0 flex-col gap-1.5 xl:order-2">
        {p.primera && <h3 className="break-words text-base font-semibold leading-snug text-dark">{producto.nombre}</h3>}
        <QueSeCompra {...p} />
      </div>
      <span className="text-base font-semibold text-dark xl:order-4 xl:pt-1.5"><CifraTabla monto={subtotalRecepcion(l)} ancho="min-w-[4rem]" /></span>
      <div className="col-span-2 flex items-center gap-2 xl:contents">
        <div className="xl:order-1"><CantidadCompra discreto nombre={nombre} valor={l.cantidad} onCantidad={(cantidad) => forma.cambiar(l.clave, { cantidad })} /></div>
        <label className="flex items-center gap-1.5 text-sm text-muted xl:order-3 xl:justify-end">
          <span className="whitespace-nowrap"><span className="xl:hidden">× </span>Q</span>
          <input inputMode="decimal" value={l.costo} onChange={(e) => forma.cambiar(l.clave, { costo: e.target.value })} placeholder="0.00" aria-label={`Costo de ${nombre}`}
            className={cn('tabular h-11 w-24 rounded-tile bg-surface px-2.5 text-right text-base font-medium text-dark ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-9 lg:text-sm', l.costo.trim() ? 'ring-line' : 'ring-gold')} />
        </label>
        <button type="button" onClick={() => forma.quitar(l.clave)} aria-label={`Quitar ${nombre}`}
          className="ml-auto grid size-11 flex-none place-items-center rounded-tile text-muted hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:size-9 xl:order-5"><Trash2 size={16} aria-hidden /></button>
      </div>
    </div>
  );
}

// Con qué comparar el costo y lo que conviene revisar. Nada de esto detiene la compra.
function Notas({ l, producto, forma, precios, cotizar, abierta, onAlternar }: RenglonProps & { abierta: boolean; onAlternar: () => void }) {
  const pedir = useAlPedir();
  const bonos = l.bonificaciones.length;
  return (
    <>
      {(forma.avisos.get(l.clave) ?? []).map((a) => (
        <p key={a} className="flex gap-1.5 text-xs text-gold-ink"><TriangleAlert size={14} className="mt-px flex-none" aria-hidden /> <span className="min-w-0">{a}</span></p>
      ))}
      <CotizadoPorOtros cotizar={cotizar} linea={l} producto={producto} />
      {!abierta && bonos > 0 && <p className="flex items-center gap-1.5 text-xs text-mint-dark"><Gift size={14} aria-hidden /> {bonos} {bonos === 1 ? 'bonificación' : 'bonificaciones'}</p>}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <CostosLinea precios={precios} proveedorId={forma.proveedorId} factor={presentacionDe(l, producto)?.factor ?? 1} costoActual={leerMonto(l.costo)} />
          {!pedir && !abierta && lotePendiente(l, producto) && <p className="text-xs text-muted">Lote pendiente</p>}
        </div>
        <button type="button" onClick={onAlternar} aria-expanded={abierta} aria-label={`Opciones de ${nombreConSabor(producto, l.varianteId)}`}
          className="-mr-1 inline-flex min-h-11 flex-none items-center gap-1 rounded-full px-2 text-xs font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-7">
          Opciones <ChevronDown size={14} className={cn('transition-transform', abierta && 'rotate-180')} aria-hidden />
        </button>
      </div>
    </>
  );
}

function Renglon(p: RenglonProps & { primera: boolean }) {
  const { l, forma } = p;
  const [abierta, setAbierta] = useState(false);
  const falta = forma.marcar ? forma.faltas.get(l.clave) ?? null : null;
  return (
    <li data-linea={l.clave} className={cn('flex scroll-my-4 flex-col gap-1.5', falta && 'border-l-4 border-gold pl-3')}>
      {falta && <p className="text-sm font-semibold text-gold-ink">{falta}</p>}
      <Fila {...p} />
      <div className="flex flex-col gap-1.5 xl:pl-[8.75rem] xl:pr-12 2xl:pl-[9.25rem] 2xl:pr-14">
        <Notas {...p} abierta={abierta} onAlternar={() => setAbierta(!abierta)} />
        {abierta && <OpcionesLinea linea={l} {...p} />}
      </div>
    </li>
  );
}

export function LineaTicketCompra({ grupo, ...p }: LineaTicketCompraProps) {
  const { lineas } = grupo;
  const { producto, forma } = p;
  const ultima = lineas[lineas.length - 1];
  const conSabor = conSabores(producto);
  return (
    <li className="flex flex-col gap-2 py-4">
      <ul aria-label={producto.nombre} className="flex flex-col gap-3">{lineas.map((l, i) => <Renglon key={l.clave} l={l} lineas={lineas} primera={i === 0} {...p} />)}</ul>
      {(conSabor || lineas.length > 1) && (
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 text-xs text-muted xl:pl-[8.75rem] 2xl:pl-[9.25rem]">
          <span className="tabular">Recibe {totalDelGrupo(producto, lineas)}{lineas.length > 1 && <> · Total <span className="font-semibold text-dark">{formatCurrency(totalRecepcion(lineas))}</span></>}</span>
          {conSabor && ultima?.varianteId && lineas.length < producto.sabores.length && (
            <button type="button" onClick={() => forma.otroSabor(ultima.clave)}
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary-soft px-3 font-semibold text-primary hover:ring-1 hover:ring-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark lg:min-h-8"><Plus size={14} aria-hidden /> Otro sabor</button>
          )}
        </div>
      )}
    </li>
  );
}
