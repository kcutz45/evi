/**
 * SinExistenciaInicial.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En Inventario inicial, la lista de productos que todavía no
 *            tienen existencia, para agregarlos con un toque (uno por uno
 *            o todos) en vez de buscarlos de a uno.
 *
 * POR QUÉ EXISTE: El cliente dijo (17-dic-2026) que el inventario inicial
 *            era «un poquito vago»: solo había un buscador. Así se ve qué
 *            falta contar.
 *
 * DEPENDE DE: lib/inventario.ts (sinExistencia, la calcula el padre), types/catalogo
 * USADO EN:   components/erp/inventario/InventarioInicial.tsx
 * ---------------------------------------------------------------
 */
import { ChevronDown, PackageOpen, Plus } from 'lucide-react';
import { NOMBRE_TIPO, type Producto } from '@/types/catalogo';

interface SinExistenciaInicialProps {
  productos: Producto[];
  // Abierta al entrar (todavía no hay líneas); después se puede cerrar.
  abierta: boolean;
  onAgregar: (p: Producto) => void;
}

// Más que esto se agrega de a poco: una lista de cientos de líneas no se revisa bien.
const MAX_AGREGAR_TODOS = 30;

export function SinExistenciaInicial({ productos, abierta, onAgregar }: SinExistenciaInicialProps) {
  if (productos.length === 0) return null;
  const primeros = productos.slice(0, MAX_AGREGAR_TODOS);
  return (
    <details open={abierta} className="group rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-card p-4 hover:bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-gold-soft text-gold-ink" aria-hidden><PackageOpen size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-dark md:text-base">Sin existencia registrada ({productos.length})</p>
          <p className="text-xs text-muted">Productos creados sin conteo inicial. Presione «Agregar» y registre la existencia.</p>
        </div>
        <ChevronDown size={17} className="flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="flex flex-col gap-2 border-t border-line p-3 md:p-4">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {productos.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-tile bg-light px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-dark">{p.nombre}</p>
                <p className="truncate text-xs text-muted">{p.marca ?? NOMBRE_TIPO[p.tipo]}</p>
              </div>
              <button type="button" onClick={() => onAgregar(p)} aria-label={`Agregar ${p.nombre}`}
                className="inline-flex min-h-11 flex-none items-center gap-1 rounded-tile bg-surface px-3 text-sm font-semibold text-primary ring-1 ring-line hover:ring-primary lg:min-h-9">
                <Plus size={15} aria-hidden /> Agregar
              </button>
            </li>
          ))}
        </ul>
        {productos.length > 1 && (
          <button type="button" onClick={() => primeros.forEach(onAgregar)}
            className="inline-flex min-h-11 w-fit items-center gap-1.5 self-end rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:min-h-10">
            <Plus size={16} aria-hidden /> {productos.length > MAX_AGREGAR_TODOS ? `Agregar los primeros ${MAX_AGREGAR_TODOS}` : `Agregar los ${productos.length}`}
          </button>
        )}
      </div>
    </details>
  );
}
