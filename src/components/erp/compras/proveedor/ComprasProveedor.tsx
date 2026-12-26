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

export function ComprasProveedor({ companyId, proveedorId, conIva }: { companyId: string; proveedorId: string; conIva: boolean }) {
  return <HistorialCompras c={useComprasProveedor(companyId, proveedorId)} tituloProductos="Productos que más le compra"
    nota={conIva ? 'Montos con IVA incluido.' : undefined} />;
}
