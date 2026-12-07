/**
 * PreciosProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Precios de un producto: pestañas por lista (Público,
 *            Mayorista…) y una tarjeta por presentación con sus escalas.
 *
 * POR QUÉ EXISTE: Fase 2b. Un mismo producto cuesta distinto según la
 *            lista del cliente y la cantidad que lleva.
 *
 * DEPENDE DE: lib/precios.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { BadgeDollarSign, Settings2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { avisoSueltas } from '@/lib/margen';
import { escalasDe } from '@/lib/precios';
import { RUTA_LISTAS_PRECIOS } from '@/lib/routes';
import type { Producto } from '@/types/catalogo';
import type { Escala, ListaPrecios, PrecioVigente } from '@/types/precios';
import { SeccionErp } from '../SeccionErp';
import { enCascada } from '../movimiento';
import { TarjetaPrecios } from './TarjetaPrecios';

interface PreciosProductoProps {
  producto: Producto;
  listas: ListaPrecios[];
  precios: PrecioVigente[];
  puedeEditar: boolean;
  onGuardar: (clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>;
}

function Pestanas({ listas, actual, onElegir }: { listas: ListaPrecios[]; actual: string; onElegir: (id: string) => void }) {
  return (
    <div role="tablist" aria-label="Listas de precios" className="flex flex-wrap gap-2">
      {listas.map((l) => (
        <button key={l.id} type="button" role="tab" aria-selected={l.id === actual} onClick={() => onElegir(l.id)}
          className={cn('min-h-11 rounded-full px-4 text-sm font-semibold ring-1 transition md:h-10 md:min-h-0',
            l.id === actual ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
          {l.nombre}{l.principal && <span className="font-normal opacity-70"> · principal</span>}
        </button>
      ))}
    </div>
  );
}

export function PreciosProducto({ producto, listas, precios, puedeEditar, onGuardar }: PreciosProductoProps) {
  const activas = listas.filter((l) => !l.archivada);
  const [elegida, setElegida] = useState(activas[0]?.id ?? '');
  const lista = activas.find((l) => l.id === elegida) ?? activas[0];
  if (!lista) return null;
  // La presentación de 1: contra ella se compara el precio por unidad.
  const base = producto.presentaciones.find((p) => p.factor === 1);
  return (
    <SeccionErp Icon={BadgeDollarSign} tono="mint" titulo="Precios"
      ayuda="Cada lista tiene su precio. Las escalas bajan el precio cuando el cliente lleva más.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pestanas listas={activas} actual={lista.id} onElegir={setElegida} />
        {puedeEditar && (
          <Link href={RUTA_LISTAS_PRECIOS} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted hover:text-dark md:h-10 md:min-h-0">
            <Settings2 size={16} aria-hidden /> Listas de precios
          </Link>
        )}
      </div>
      {/* key: al cambiar de lista, los editores abiertos se cierran. */}
      <ul key={lista.id} className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {producto.presentaciones.map((p, i) => {
          const escalas = escalasDe(precios, lista.id, p.id);
          const desde1 = escalas.find((e) => e.minimo === 1)?.precio;
          return (
            <TarjetaPrecios key={p.id} presentacion={p} escalas={escalas} principal={lista.principal}
              porUnidad={base && p.factor > 1 && desde1 !== undefined ? `${formatCurrency(desde1 / p.factor)} por ${base.nombre.toLowerCase()}` : null}
              aviso={avisoSueltas(p, desde1, base, base ? escalasDe(precios, lista.id, base.id) : [])}
              puedeEditar={puedeEditar} className={enCascada(i)}
              onGuardar={(clave, e) => onGuardar(clave, lista.id, p.id, e)} />
          );
        })}
      </ul>
    </SeccionErp>
  );
}
