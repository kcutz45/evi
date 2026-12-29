/**
 * ComprasProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña Compras del proveedor: cuánto, cuándo y qué se le ha comprado.
 *
 * POR QUÉ EXISTE: Antes había que buscarlo entre todas las compras registradas.
 *
 * DEPENDE DE: hooks/useComprasProveedor.ts, ficha/HistorialCompras.tsx
 * USADO EN:   PantallaProveedor.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useComprasProveedor } from '@/hooks/useComprasProveedor';
import { HistorialCompras } from '../../ficha/HistorialCompras';

export function ComprasProveedor({ companyId, proveedorId }: { companyId: string; proveedorId: string }) {
  return <HistorialCompras c={useComprasProveedor(companyId, proveedorId)} tituloProductos="Productos más comprados" />;
}
