/**
 * TicketRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una línea de la recepción ya llenada, cerrada como un
 *            renglón de ticket: "100 fardo × Q88.00 · +1 bonificación ·
 *            Q8,800.00". Al tocarla se abre otra vez para corregirla.
 *
 * POR QUÉ EXISTE: Con muchos productos, tenerlos todos abiertos no deja
 *            ver nada. Solo la línea en la que se trabaja va abierta;
 *            las demás se achican, y si les falta algo se marcan.
 *
 * USADO EN:   components/erp/compras/recepcion/FilaRecepcion.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronDown, Clock, Gift } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { lotePendiente, presentacionDe, subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import { enPlural } from '@/lib/catalogo';
import { partesLinea, textoUnidades, totalesPorProducto } from '@/lib/unidadesRecepcion';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { useAlPedir } from './modoLineas';

interface TicketRecepcionProps {
  linea: LineaRecepcion;
  producto: Producto;
  falta: string | null;
  onAbrir: () => void;
}

const ETIQUETA = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium';

function detalle(l: LineaRecepcion, p: Producto, pedir: boolean): string {
  const pres = presentacionDe(l, p)?.nombre.toLowerCase() ?? '';
  if (!l.cantidad.trim()) return 'Sin cantidad';
  // Unidades de este producto (lo pagado más su bonificación del mismo producto).
  const [total] = totalesPorProducto(partesLinea(l, p, new Map([[p.id, p]])));
  const verbo = pedir ? 'son' : 'entran';
  const unidades = total ? ` · ${verbo} ${textoUnidades(total.unidades, total.base)}` : '';
  return `${l.cantidad} ${enPlural(Number(l.cantidad), pres)}${l.costo.trim() ? ` × Q${l.costo}` : ''}${unidades}`;
}

export function TicketRecepcion({ linea, producto, falta, onAbrir }: TicketRecepcionProps) {
  const bonos = linea.bonificaciones.length;
  const pedir = useAlPedir();
  const sinCosto = !linea.costo.trim();
  const borde = falta ? 'ring-gold' : sinCosto ? 'ring-gold/70' : 'ring-line';
  return (
    <li>
      <button type="button" onClick={onAbrir} aria-label={`Abrir ${producto.nombre}`}
        className={cn('flex w-full flex-col gap-1 rounded-card bg-surface px-3 py-2.5 text-left ring-1 hover:ring-dark', borde)}>
        <span className="flex w-full items-center gap-3">
          <ChevronDown size={16} className="flex-none text-muted" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{nombreConSabor(producto, linea.varianteId)}</span>
            <span className="block text-xs font-medium text-muted">{detalle(linea, producto, pedir)}</span>
          </span>
          <span className="hidden flex-wrap justify-end gap-1.5 sm:flex">
            {bonos > 0 && <span className={cn(ETIQUETA, 'bg-mint-soft text-mint-dark')}><Gift size={12} aria-hidden /> +{bonos} bonificación{bonos === 1 ? '' : 'es'}</span>}
            {!pedir && lotePendiente(linea, producto) && <span className={cn(ETIQUETA, 'bg-gold-soft text-gold-ink')}><Clock size={12} aria-hidden /> Lote pendiente</span>}
          </span>
          {sinCosto ? (
            <span className={cn(ETIQUETA, 'flex-none whitespace-nowrap bg-gold-soft text-gold-ink')}>Falta costo</span>
          ) : (
            <span className="flex-none font-semibold"><CifraTabla monto={subtotalRecepcion(linea)} /></span>
          )}
        </span>
        {falta && <span className="pl-7 text-xs font-medium text-gold-dark">{falta}</span>}
      </button>
    </li>
  );
}
