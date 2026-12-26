/**
 * preciosProveedor.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El último precio de cada producto de un proveedor, cuánto cambió y si otro lo da más barato.
 *
 * POR QUÉ EXISTE: Es la pregunta al negociar: qué subió y con quién conviene comprar.
 *
 * DEPENDE DE: types/historialCompras.ts, services/erp/costoPapelService.ts (tipo)
 * USADO EN:   components/erp/compras/proveedor/PreciosProveedor.tsx
 * ---------------------------------------------------------------
 */
import type { UltimaCompra } from '@/services/erp/costoPapelService';
import type { CompraProveedor, PrecioProveedor, RenglonProveedor } from '@/types/historialCompras';

// Menos de un centavo es redondeo, no un cambio de precio.
const CENTAVO = 0.01;
const distinto = (a: number, b: number) => Math.abs(a - b) >= CENTAVO;

// El proveedor que lo dio más barato la última vez, si alguno lo hizo.
function masBarato(r: RenglonProveedor, proveedorId: string, otros: UltimaCompra[]): PrecioProveedor['masBarato'] {
  const menor = otros.filter((o) => o.proveedorId !== proveedorId).sort((a, b) => a.costo - b.costo)[0];
  if (!menor) return null;
  const costo = menor.costo * r.factor;
  return costo < r.costo && distinto(costo, r.costo) ? { proveedor: menor.proveedor ?? 'Otro proveedor', costo } : null;
}

// compras: de la más nueva a la más vieja. otros: por variante, costo por unidad de cada proveedor.
export function preciosDeProveedor(compras: CompraProveedor[], proveedorId: string, otros: Map<string, UltimaCompra[]>): PrecioProveedor[] {
  const precios = new Map<string, PrecioProveedor>();
  const pagados = compras.flatMap((c) => c.renglones.filter((r) => !r.bonificacion && r.costo > 0).map((r) => ({ r, fecha: c.fecha })));
  for (const { r, fecha } of pagados) {
    const p = precios.get(r.clave);
    if (!p) {
      precios.set(r.clave, { clave: r.clave, productoId: r.productoId, descripcion: r.descripcion, presentacion: r.presentacion, costo: r.costo, fecha,
        anterior: null, masBarato: masBarato(r, proveedorId, otros.get(r.varianteId) ?? []) });
    } else if (p.anterior === null && distinto(p.costo, r.costo)) precios.set(r.clave, { ...p, anterior: r.costo });
  }
  return [...precios.values()].sort((a, b) => a.descripcion.localeCompare(b.descripcion, 'es'));
}
