/**
 * useBuscadorErp.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Datos del buscador global del ERP: productos, clientes y
 *            proveedores de la empresa, ya convertidos en resultados
 *            con su enlace: { data, isLoading, error }.
 *
 * POR QUÉ EXISTE: El buscador filtra mientras se escribe sin consultar
 *            con cada letra. La ventana se monta al abrirse, así que
 *            carga de nuevo cada vez (no muestra un producto ya borrado).
 *
 * DEPENDE DE: services/erp (productoService, fiadoService, compraService),
 *             lib/buscadorErp.ts, hooks/useAsyncData.ts
 * USADO EN:   components/erp/BuscadorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { ResultadoBusqueda } from '@/lib/buscadorErp';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_PROVEEDORES, rutaCliente, rutaProveedor, rutaProducto } from '@/lib/routes';
import { listarProveedores } from '@/services/erp/compraService';
import { listarCuentas } from '@/services/erp/fiadoService';
import { listarProductos } from '@/services/erp/productoService';
import type { Producto } from '@/types/catalogo';
import type { CuentaCliente } from '@/types/clientes';
import type { Proveedor } from '@/types/compras';
import { useAccesoErp } from './useAccesoErp';
import { useAsyncData } from './useAsyncData';

const VACIO: ResultadoBusqueda[] = [];

const deProducto = (p: Producto): ResultadoBusqueda => ({
  id: `producto-${p.id}`, tipo: 'producto', titulo: p.nombre, href: rutaProducto(p.id),
  detalle: [p.marca, p.sku].filter(Boolean).join(' · ') || 'Producto',
  // El código de barras también encuentra el producto (pasarlo por el lector en el buscador).
  claves: p.presentaciones.flatMap((x) => [x.nombre, ...x.codigos]).join(' '),
});

const deCliente = (c: CuentaCliente): ResultadoBusqueda => ({
  id: `cliente-${c.id}`, tipo: 'cliente', titulo: c.nombre, href: rutaCliente(c.id),
  detalle: c.debe > 0 ? `Debe ${formatCurrency(c.debe)}` : `NIT ${c.nit}`,
  claves: `${c.nit} ${c.telefono ?? ''}`,
});

const deProveedor = (p: Proveedor): ResultadoBusqueda => ({
  id: `proveedor-${p.id}`, tipo: 'proveedor', titulo: p.nombre, href: rutaProveedor(p.id),
  detalle: `NIT ${p.nit}`, claves: `${p.contacto ?? ''} ${p.telefono ?? ''}`,
});

async function cargarTodo(companyId: string, conProveedores: boolean): Promise<ResultadoBusqueda[]> {
  const [productos, clientes, proveedores] = await Promise.all([
    listarProductos(companyId), listarCuentas(companyId, ''), conProveedores ? listarProveedores(companyId) : [],
  ]);
  return [
    ...productos.filter((p) => !p.archivado).map(deProducto),
    ...clientes.filter((c) => !c.archivado).map(deCliente),
    ...proveedores.filter((p) => !p.archivado).map(deProveedor),
  ];
}

export function useBuscadorErp(companyId: string) {
  const conProveedores = useAccesoErp()(RUTA_PROVEEDORES);
  return useAsyncData(() => cargarTodo(companyId, conProveedores), VACIO, `${companyId}|${conProveedores}`);
}
