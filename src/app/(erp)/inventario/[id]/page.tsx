/**
 * page.tsx — /inventario/[id]
 * ---------------------------------------------------------------
 * PROPÓSITO: Llevar los enlaces viejos del Kardex a la ficha única
 *            del producto (/productos/[id]).
 *
 * POR QUÉ EXISTE: El Kardex ahora es la pestaña «Movimientos» de la
 *            ficha (17-dic-2026); esta dirección sigue sirviendo.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   ruta /inventario/<productoId>
 * ---------------------------------------------------------------
 */
import { redirect } from 'next/navigation';
import { rutaProducto } from '@/lib/routes';

export default function KardexPage({ params }: { params: { id: string } }) {
  redirect(rutaProducto(params.id));
}
