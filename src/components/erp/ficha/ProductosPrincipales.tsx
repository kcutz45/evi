/**
 * ProductosPrincipales.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los productos que más dinero suman en un historial de compras.
 *
 * POR QUÉ EXISTE: Dice qué lleva más un cliente o qué se le compra más a un proveedor.
 *
 * DEPENDE DE: lib/catalogo.ts, lib/formatCurrency.ts
 * USADO EN:   HistorialCompras.tsx, ResumenCliente.tsx, ResumenProveedor.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { enPlural } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ProductoComprado } from '@/types/historialCompras';
import { TARJETA_FICHA } from '../productos/ficha/estilosFicha';

const MAX_PRODUCTOS = 10;

export function ProductosPrincipales({ titulo, productos, maximo = MAX_PRODUCTOS }: { titulo: string; productos: ProductoComprado[]; maximo?: number }) {
  return (
    <section className={TARJETA_FICHA} aria-label={titulo}>
      <h2 className="text-base font-semibold">{titulo}</h2>
      <ol className="flex flex-col divide-y divide-line">
        {productos.slice(0, maximo).map((p) => (
          <li key={p.clave} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="block break-words font-semibold">{p.descripcion}</span>
              <span className="block text-xs text-muted">
                {p.cantidad.toLocaleString('es-GT')} {enPlural(p.cantidad, p.presentacion.toLowerCase())} · en {p.veces} {enPlural(p.veces, 'compra')}
              </span>
            </span>
            <span className="flex-none font-semibold"><CifraTabla monto={p.total} /></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
