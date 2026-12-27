/**
 * DetalleProducto.tsx
 *
 * PROPÓSITO:  Lo que se despliega al tocar un producto en la lista: sus datos
 *             cortos, sus presentaciones con precio y el botón a su ficha.
 * POR QUÉ EXISTE: Ver el producto sin salir de la lista (dueño, 26-dic-2026).
 * DEPENDE DE: ComunProductos.tsx, lib/routes.ts
 * USADO EN:   components/erp/productos/lista/PropuestaCompacta.tsx
 */
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type { TextoExistencia } from '@/lib/inventario';
import { rutaProducto } from '@/lib/routes';
import { NOMBRE_TIPO, type Producto } from '@/types/catalogo';
import { DetallePresentaciones } from './ComunProductos';

export function DetalleProducto({ producto: p, categoria, hay }: { producto: Producto; categoria: string | null; hay: TextoExistencia | null }) {
  const datos: [string, string][] = [
    ['Marca', p.marca ?? 'Sin marca'], ['Categoría', categoria ?? 'Sin categoría'], ['Tipo', NOMBRE_TIPO[p.tipo]], ['Código interno', p.sku],
  ];
  if (hay) datos.push(['Existencia', hay.equivalencia ?? hay.principal]);
  return (
    <div className="grid gap-4 border-t border-line bg-light/70 p-3 md:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line">
        <dl className="flex flex-col gap-2 text-sm">
          {datos.map(([texto, valor]) => (
            <div key={texto} className="flex items-baseline justify-between gap-3">
              <dt className="flex-none text-xs text-muted">{texto}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-dark">{valor}</dd>
            </div>
          ))}
        </dl>
        <Link href={rutaProducto(p.id)}
          className="mt-auto inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile bg-primary px-4 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-10 lg:min-h-0">
          Abrir ficha <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>
      <DetallePresentaciones producto={p} />
    </div>
  );
}
