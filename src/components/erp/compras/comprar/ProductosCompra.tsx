/**
 * ProductosCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los productos que se están comprando, en columnas y editables.
 *
 * POR QUÉ EXISTE: El ticket quedaba angosto para editar: aquí se ve qué se compra y cómo; el ticket es el resumen (dueño, 29-dic-2026).
 *
 * DEPENDE DE: LineaTicketCompra, FaltaTicket
 * USADO EN:   PasoPuntoCompra
 * ---------------------------------------------------------------
 */
import type { Cotizar } from '@/hooks/useCotizar';
import type { PreciosProveedores } from '@/hooks/usePreciosProveedores';
import { agruparPorProducto } from '@/lib/carritoCompra';
import { cn } from '@/lib/cn';
import type { Producto } from '@/types/catalogo';
import { FaltaTicket } from './FaltaTicket';
import { COLUMNAS_COMPRA, LineaTicketCompra, type FormaTicket } from './LineaTicketCompra';

interface ProductosCompraProps { forma: FormaTicket; productos: Producto[]; precios: PreciosProveedores; cotizar: Cotizar }

export function ProductosCompra({ forma, productos, precios, cotizar }: ProductosCompraProps) {
  if (forma.lineas.length === 0) return <p className="rounded-sheet bg-surface px-4 py-10 text-center text-sm text-muted shadow-card ring-1 ring-line">Busque o escanee un producto.</p>;
  const porId = new Map(productos.map((p) => [p.id, p]));
  return (
    <section aria-label="Productos de la compra" className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div aria-hidden className={cn('hidden border-b border-line bg-light px-4 py-2.5 text-xs font-medium text-muted', COLUMNAS_COMPRA)}>
        <span className="text-center">Cantidad</span><span>Producto</span><span className="text-right">Costo</span><span className="text-right">Total</span><span />
      </div>
      <div className="px-4 pt-3 empty:hidden lg:hidden"><FaltaTicket forma={forma} productos={productos} /></div>
      <ul className="divide-y divide-line px-4">
        {agruparPorProducto(forma.lineas).map((g) => {
          const producto = porId.get(g.productoId);
          return producto && <LineaTicketCompra key={g.clave} grupo={g} producto={producto} productos={productos} forma={forma} cotizar={cotizar} precios={precios.size === 0 ? null : precios.get(producto.id) ?? []} />;
        })}
      </ul>
    </section>
  );
}
