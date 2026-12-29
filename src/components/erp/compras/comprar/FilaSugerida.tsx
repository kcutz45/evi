/**
 * FilaSugerida.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un producto sugerido: por qué, cuánto hay, cuánto conviene comprar y el botón que lo suma al ticket.
 *
 * POR QUÉ EXISTE: «El comprador necesita saber por qué va a comprar ese producto» (dueño, 29-dic-2026).
 *
 * DEPENDE DE: lib/sugeridosCompra.ts, lib/inventario.ts
 * USADO EN:   SugeridosCompra, AdelantoSugerencias
 * ---------------------------------------------------------------
 */
import { Check, Plus } from 'lucide-react';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoExistencia } from '@/lib/inventario';
import { DIAS_VENTAS } from '@/lib/armarRecomendacion';
import { costoLineaRecomendada } from '@/lib/recomendacionCompras';
import { motivoSugerido, porReponer, type Sugerido } from '@/lib/sugeridosCompra';
import type { Producto } from '@/types/catalogo';
import type { Existencia } from '@/types/inventario';
import { textoCantidadSugerida } from '../sugerencias/FilaSugerenciaProveedor';

type Dato = [etiqueta: string, valor: string];

function datosDe(s: Sugerido, p: Producto, existencia: Existencia | undefined, hoy: string): Dato[] {
  const cuanto = (n: number) => textoExistencia(n, p).principal;
  const fecha = s.urgente ? s.item.fechaUltimaCompra : s.item.fecha;
  return [
    ['Existencia', cuanto(existencia?.total ?? 0)],
    ...(p.minimo > 0 ? [['Mínimo', cuanto(p.minimo)] as Dato] : []),
    ...(s.urgente ? [[`Vendido en ${DIAS_VENTAS} días`, cuanto(s.item.ventas30Dias)] as Dato] : []),
    ...(s.urgente && s.item.enRuta > 0 ? [['En camino', cuanto(s.item.enRuta)] as Dato] : []),
    ...(fecha ? [['Última compra', fechaCorta(fecha, hoy)] as Dato] : []),
  ];
}

// Lo que se sugiere y su costo; con existencia suficiente, solo el último costo.
export function textoSugerencia(s: Sugerido): string {
  if (s.urgente) {
    const costo = s.item.ultimoCostoPresentacion === null ? '' : ` · ${formatCurrency(costoLineaRecomendada(s.item, s.item.cantidadSugerida))}`;
    return `Comprar ${textoCantidadSugerida(s.item)}${costo}`;
  }
  const presentacion = nombrePresentable(s.item.presentacion);
  if (s.reponer > 0) return `Comprar ${s.reponer} ${enPlural(s.reponer, presentacion).toLowerCase()} · ${formatCurrency(s.reponer * s.item.costo)}`;
  return `Último costo: ${formatCurrency(s.item.costo)} por ${presentacion.toLowerCase()}`;
}

interface FilaSugeridaProps { s: Sugerido; producto: Producto; existencia?: Existencia; puesto: boolean; hoy: string; onAgregar: () => void }

export function FilaSugerida({ s, producto, existencia, puesto, hoy, onAgregar }: FilaSugeridaProps) {
  const falta = porReponer(s);
  return (
    <li className="overflow-hidden rounded-card ring-1 ring-line">
      <div className="px-4 pt-3.5">
        <h4 className="break-words text-base font-semibold leading-tight text-dark">{producto.nombre}</h4>
        <p className={cn('mt-1 text-sm font-medium', falta ? 'text-gold-ink' : 'text-muted')}>{motivoSugerido(s, existencia)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-4 py-3 sm:grid-cols-4">
        {datosDe(s, producto, existencia, hoy).map(([k, v], i) => (
          <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className={cn('tabular text-sm text-dark', i === 0 && 'font-semibold')}>{v}</dd></div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-3 border-t border-line bg-light py-2 pl-4 pr-2">
        <p className={cn('tabular min-w-0 text-sm', falta ? 'font-semibold text-dark' : 'text-muted')}>{textoSugerencia(s)}</p>
        {puesto ? <span className="inline-flex min-h-11 flex-none items-center gap-1.5 px-2 text-sm font-medium text-mint-dark"><Check size={16} aria-hidden /> En el ticket</span> : (
          <button type="button" onClick={onAgregar} aria-label={`Agregar ${producto.nombre} al ticket`}
            className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile bg-surface px-4 text-sm font-semibold text-primary ring-1 ring-primary/40 hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark"><Plus size={16} aria-hidden /> Agregar</button>
        )}
      </div>
    </li>
  );
}
