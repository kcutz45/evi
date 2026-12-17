/**
 * PasoTipoCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Primer paso del flujo rediseñado de «Nueva compra» (Punto
 *            68.1): elegir si la mercadería ingresa de inmediato («Ya la
 *            tengo aquí») o queda en tránsito («Va en ruta»).
 *
 * POR QUÉ EXISTE: Separa claramente una compra entregada en el acto de
 *            una adquirida en el local del proveedor que todavía viaja y
 *            no debe sumar al inventario hasta recibirse.
 *
 * DEPENDE DE: components/erp/inventario/movimiento/TarjetaOpcion.tsx,
 *             lib/nuevaCompra.ts
 * USADO EN:   app/(erp)/muestra-compras/VistaMuestraCompras.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { PackageCheck, Truck } from 'lucide-react';
import { TarjetaOpcion } from '@/components/erp/inventario/movimiento/TarjetaOpcion';
import type { TipoCompraNueva } from '@/lib/nuevaCompra';

interface PasoTipoCompraProps {
  tipo: TipoCompraNueva;
  onTipo: (tipo: TipoCompraNueva) => void;
}

export function PasoTipoCompra({ tipo, onTipo }: PasoTipoCompraProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dark">¿Qué tipo de compra es?</h2>
        <p className="text-sm font-normal text-muted">
          Definí si la mercadería ingresa hoy al inventario o si permanece en tránsito hasta su llegada.
        </p>
      </div>
      <div role="radiogroup" aria-label="Tipo de compra" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <TarjetaOpcion
          Icon={PackageCheck}
          titulo="Ya la tengo aquí"
          ayuda="Se suma al inventario de inmediato en la tienda o bodega que elijas."
          ejemplo="Compra entregada en mostrador o que trajiste directamente al local"
          elegida={tipo === 'en_sitio'}
          onElegir={() => onTipo('en_sitio')}
        />
        <TarjetaOpcion
          Icon={Truck}
          titulo="Va en ruta"
          ayuda="Queda registrada en «En ruta» con su fecha esperada; entra al inventario cuando se reciba."
          ejemplo="Compra realizada al proveedor cuyo envío o traslado llega después"
          elegida={tipo === 'en_ruta'}
          onElegir={() => onTipo('en_ruta')}
        />
      </div>
    </div>
  );
}
