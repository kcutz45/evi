/**
 * IndicadoresProductos.tsx
 *
 * PROPÓSITO:  Cuatro tarjetas arriba de Productos: total, con existencia, agotados
 *             y sin precio. Al tocar una, la lista queda filtrada.
 * POR QUÉ EXISTE: El dueño pidió una lista más presentable, como sus referencias
 *             (26-dic-2026). Resume y filtra a la vez, sin otra fila de botones.
 * DEPENDE DE: lib/listaProductosFiltro.ts
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 */
import { Boxes, PackageCheck, PackageX, Tag, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { filtrarPorEstado, type EstadoLista, type Existencias } from '@/lib/listaProductosFiltro';
import type { Producto } from '@/types/catalogo';

const TARJETAS: { estado: EstadoLista; texto: string; Icon: LucideIcon; tono: string }[] = [
  { estado: 'todos', texto: 'Todos los productos', Icon: Boxes, tono: 'bg-primary-soft text-primary dark:text-dark' },
  { estado: 'con_existencia', texto: 'Con existencia', Icon: PackageCheck, tono: 'bg-mint-soft text-mint-dark' },
  { estado: 'agotado', texto: 'Agotados', Icon: PackageX, tono: 'bg-gold-soft text-gold-ink' },
  { estado: 'sin_precio', texto: 'Con precio pendiente', Icon: Tag, tono: 'bg-track text-muted' },
];

interface IndicadoresProductosProps {
  productos: Producto[];
  existencias: Existencias;
  conExistencias: boolean;
  estado: EstadoLista;
  onEstado: (e: EstadoLista) => void;
}

const POR_EXISTENCIA: EstadoLista[] = ['con_existencia', 'agotado'];

export function IndicadoresProductos({ productos, existencias, conExistencias, estado, onEstado }: IndicadoresProductosProps) {
  const tarjetas = conExistencias ? TARJETAS : TARJETAS.filter((t) => !POR_EXISTENCIA.includes(t.estado));
  return (
    <div role="group" aria-label="Filtrar por estado" className={cn('grid grid-cols-2 gap-2.5 md:gap-3', conExistencias && 'lg:grid-cols-4')}>
      {tarjetas.map(({ estado: e, texto, Icon, tono }) => {
        const cargando = existencias === null && POR_EXISTENCIA.includes(e);
        return (
          <button key={e} type="button" aria-pressed={estado === e} onClick={() => onEstado(estado === e ? 'todos' : e)}
            className={cn('flex min-w-0 items-center gap-3 rounded-sheet bg-surface p-3 text-left shadow-card transition-shadow hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:px-4',
              estado === e ? 'ring-2 ring-primary' : 'ring-1 ring-line')}>
            <span className={cn('hidden size-9 flex-none place-items-center rounded-full sm:grid', tono)}><Icon size={17} aria-hidden /></span>
            <span className="min-w-0">
              <span className="block text-xs font-medium leading-snug text-muted">{texto}</span>
              <span className="tabular block text-xl font-semibold leading-tight tracking-tight text-dark">
                {cargando ? '…' : filtrarPorEstado(productos, e, existencias).length.toLocaleString('en-US')}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
