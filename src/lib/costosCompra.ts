/**
 * costosCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Con qué comparar el costo de un producto al comprarlo: el último, el promedio y si otro proveedor cobró menos.
 *
 * POR QUÉ EXISTE: El dueño decide la compra con esos tres datos a la vista (28-dic-2026). Todos van como en el comprobante
 *            (con IVA si lo trae): el promedio del inventario va sin IVA y no se puede comparar con el papel.
 *
 * DEPENDE DE: services/erp/costoPapelService.ts
 * USADO EN:   components/erp/compras/comprar/CostosLinea.tsx
 * ---------------------------------------------------------------
 */
import type { CostoProveedor } from '@/services/erp/costoPapelService';

const MEDIO_CENTAVO = 0.005;

export interface ComparaCosto {
  ultimo: number;
  // De quién es el último, si no es el proveedor elegido.
  ultimoDeOtro: string | null;
  promedio: number;
  // Otro proveedor que cobró menos que el costo escrito.
  menor: { proveedor: string; costo: number } | null;
}

// factor: unidades de la presentación. costoActual: el escrito en la compra, por presentación.
export function compararCosto(precios: CostoProveedor[], proveedorId: string, factor: number, costoActual: number | null): ComparaCosto | null {
  if (precios.length === 0) return null;
  const deEste = precios.find((p) => p.proveedorId === proveedorId);
  const ultimo = deEste ?? precios.reduce((a, b) => (b.fecha > a.fecha ? b : a));
  const unidades = precios.reduce((t, p) => t + p.unidades, 0);
  const otro = precios.filter((p) => p.proveedor && p.proveedorId !== proveedorId).reduce<CostoProveedor | null>((a, b) => (!a || b.costo < a.costo ? b : a), null);
  const contra = costoActual ?? ultimo.costo * factor;
  return {
    ultimo: ultimo.costo * factor,
    ultimoDeOtro: deEste ? null : ultimo.proveedor,
    promedio: (precios.reduce((t, p) => t + p.gastado, 0) / unidades) * factor,
    menor: otro?.proveedor && otro.costo * factor < contra - MEDIO_CENTAVO ? { proveedor: otro.proveedor, costo: otro.costo * factor } : null,
  };
}
