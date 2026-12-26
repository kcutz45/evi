/**
 * FilaSugerenciaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una fila dentro del bloque «Por agotarse»: muestra el
 *            nombre completo del producto, si está agotado (en dorado) o
 *            cuánto queda, la cantidad sugerida en su presentación, el
 *            último costo con CifraTabla y el botón «Agregar».
 *
 * POR QUÉ EXISTE: Ronda 18 (Punto 94): el dueño necesita ver y agregar
 *            rápido los productos por agotarse sin truncar nombres ni
 *            perder la alineación contable de los costos.
 *
 * DEPENDE DE: components/erp/CifraTabla.tsx, lib/cn.ts,
 *             lib/recomendacionCompras.ts, lib/unidadesRecepcion.ts
 * USADO EN:   components/erp/compras/sugerencias/SugerenciasProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus } from 'lucide-react';
import { CifraTabla } from '@/components/erp/CifraTabla';
import { cn } from '@/lib/cn';
import { costoLineaRecomendada, type ProductoRecomendado } from '@/lib/recomendacionCompras';
import { enPlural } from '@/lib/catalogo';

interface FilaSugerenciaProveedorProps {
  item: ProductoRecomendado;
  onAgregar: (item: ProductoRecomendado) => void;
}

export function textoEstado(item: ProductoRecomendado): string {
  if (item.urgencia === 'agotado') return 'Agotado';
  const quedan = item.existenciaTotal === 1
    ? 'Queda 1'
    : `Quedan ${item.existenciaTotal.toLocaleString('es-GT')}`;
  if (item.urgencia === 'pocos_dias' && item.diasRestantes !== null) {
    const dias = item.diasRestantes === 0
      ? 'alcanza menos de 1 día'
      : item.diasRestantes === 1
        ? 'alcanza 1 día'
        : `alcanza ${item.diasRestantes} días`;
    return `${quedan} · ${dias}`;
  }
  return `${quedan}, el mínimo es ${item.minimo.toLocaleString('es-GT')}`;
}

export function textoCantidadSugerida(item: ProductoRecomendado): string {
  const base = (item.presentacionSugerida ?? item.unidadBase).toLowerCase();
  return `${item.cantidadSugerida.toLocaleString('es-GT')} ${enPlural(item.cantidadSugerida, base)}`;
}

function CostoSugerido({ costo }: { costo: number | null }) {
  return (
    <div className="w-[5.25rem] flex-none">
      {costo !== null ? (
        <CifraTabla monto={costo} ancho="min-w-[4.75rem]" className="text-sm font-medium text-dark" />
      ) : (
        <span className="block text-right text-xs text-muted">Sin costo</span>
      )}
    </div>
  );
}

export function FilaSugerenciaProveedor({ item, onAgregar }: FilaSugerenciaProveedorProps) {
  const agotado = item.urgencia === 'agotado';
  return (
    <li
      className={cn(
        'flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3',
        agotado ? 'border-l-2 border-gold bg-gold-soft/40' : 'bg-light',
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold leading-snug text-dark">{item.nombre}</p>
        {agotado ? (
          <span className="mt-1 inline-flex items-center rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-ink ring-1 ring-gold/40">
            Agotado
          </span>
        ) : (
          <p className="mt-0.5 text-xs font-normal text-muted">{textoEstado(item)}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-none sm:flex-nowrap sm:justify-end sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="whitespace-nowrap rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-dark ring-1 ring-line">
            {textoCantidadSugerida(item)}
          </span>
          {/* El total de la línea (2 fardos × Q88 = Q176), no el precio de uno: al lado de «2 fardos» se lee como total. */}
          <CostoSugerido costo={item.ultimoCostoPresentacion === null ? null : costoLineaRecomendada(item, item.cantidadSugerida)} />
        </div>
        <button
          type="button"
          onClick={() => onAgregar(item)}
          aria-label={`Agregar ${item.nombre}`}
          className="inline-flex min-h-11 w-full flex-none items-center justify-center gap-1 whitespace-nowrap rounded-tile bg-surface px-3 text-xs font-semibold text-dark ring-1 ring-line transition-colors hover:bg-primary hover:text-white hover:ring-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto lg:h-8 lg:min-h-0"
        >
          <Plus size={14} aria-hidden /> Agregar
        </button>
      </div>
    </li>
  );
}
