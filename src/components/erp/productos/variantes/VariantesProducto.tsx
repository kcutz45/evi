/**
 * VariantesProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Sección «Variantes» de la ficha: cada variante (sabor,
 *            color…) en su propia fila con existencia, SKU, códigos y
 *            precio por presentación; botones para agregar o corregir.
 *
 * POR QUÉ EXISTE: Reemplaza «Sabores separados por coma». El cliente pidió
 *            (17-dic-2026) agregarlas una por una porque cada sabor tiene sus
 *            propios códigos y algunos cuestan distinto.
 *
 * DEPENDE DE: lib/variantes.ts, lib/inventario.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import { Layers, Pencil, Plus } from 'lucide-react';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones } from '@/lib/inventario';
import { filasVariantes, sinNombrar, type FilaVariante } from '@/lib/variantes';
import type { FichaProducto } from '@/types/precios';
import { SeccionErp } from '../../SeccionErp';

interface VariantesProductoProps {
  ficha: FichaProducto;
  puedeEditar: boolean;
  onAgregar: () => void;
  onEditar: (varianteId: string) => void;
}

function Fila({ v, ficha, puedeEditar, onEditar }: { v: FilaVariante; ficha: FichaProducto; puedeEditar: boolean; onEditar: () => void }) {
  const conExistencias = useVeExistencias();
  return (
    <li className="flex flex-col gap-2.5 rounded-tile bg-light p-3 ring-1 ring-line">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-dark">{v.nombre}</p>
          <p className="text-xs font-normal text-muted">
            <span className="font-mono">{v.sku}</span>{conExistencias && ` · ${v.existencia > 0 ? `Hay ${enPresentaciones(v.existencia, ficha.producto)}` : 'Sin existencia'}`}
          </p>
        </div>
        {puedeEditar && (
          <button type="button" onClick={onEditar} aria-label={`Corregir ${v.nombre}`}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-tile px-3 text-xs font-semibold text-muted ring-1 ring-line hover:bg-surface hover:text-dark lg:min-h-9">
            <Pencil size={14} aria-hidden /> Corregir
          </button>
        )}
      </div>
      <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {v.presentaciones.map((x) => (
          <div key={x.id} className="flex min-w-0 items-baseline justify-between gap-2 rounded-tile bg-surface px-2.5 py-1.5">
            <dt className="min-w-0">
              <span className="block text-xs font-medium text-dark">{x.nombre}</span>
              <span className="block truncate font-mono text-xs text-muted">{x.codigos.join(' · ') || 'Sin código propio'}</span>
            </dt>
            <dd className={cn('tabular shrink-0 text-right text-sm font-semibold', x.precio === null ? 'text-gold-ink' : 'text-dark')}>
              {x.precio === null ? 'Sin precio' : formatCurrency(x.precio)}
              {x.propio && <span className="block text-xs font-medium text-primary-dark">Precio propio</span>}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

export function VariantesProducto({ ficha, puedeEditar, onAgregar, onEditar }: VariantesProductoProps) {
  const p = ficha.producto;
  const una = p.sabores.length <= 1 && sinNombrar(p);
  if (una && !puedeEditar) return null;
  return (
    <SeccionErp Icon={Layers} titulo="Variantes"
      ayuda="Sabores, colores o tamaños, con existencia propia.">
      {una ? (
        <p className="rounded-tile bg-light px-3 py-2.5 text-sm font-normal text-muted">
          Este producto no tiene variantes: todo se cuenta junto. Si viene en varios sabores, agréguelos uno por uno.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
          {filasVariantes(ficha).map((v) => <Fila key={v.id} v={v} ficha={ficha} puedeEditar={puedeEditar} onEditar={() => onEditar(v.id)} />)}
        </ul>
      )}
      {puedeEditar && (
        <button type="button" onClick={onAgregar}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:min-h-10">
          <Plus size={16} aria-hidden /> Agregar variante
        </button>
      )}
    </SeccionErp>
  );
}
