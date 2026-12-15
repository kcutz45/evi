/**
 * page.tsx (/inventario/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: El Kardex de un producto de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, sus permisos y useKardex con la
 *            pantalla, que solo pinta. Cualquier miembro puede verlo;
 *            los botones de ajuste, merma y traslado salen según el rol.
 *            Fase 3.
 *
 * USADO EN:   ruta /inventario/<productoId> (rutaKardex)
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from '@/components/erp/EstadoErp';
import { KardexProducto } from '@/components/erp/kardex/KardexProducto';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useKardex } from '@/hooks/useKardex';
import { tiposPermitidos } from '@/lib/movimientoInventario';

export default function KardexPage({ params }: { params: { id: string } }) {
  const { activa, esDueno } = useEmpresaActual();
  const kardex = useKardex(activa?.id ?? null, params.id);
  if (!activa) return null;
  if (kardex.isLoading) return <EstadoErp tipo="cargando" />;
  if (kardex.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los movimientos" mensaje={kardex.error} onReintentar={kardex.recargar} />;
  const { producto } = kardex.data;
  if (!producto) return <EstadoErp tipo="error" titulo="No encontramos ese producto" mensaje="Puede que sea de otra empresa. Volvé a Inventario." />;
  return <KardexProducto datos={{ ...kardex.data, producto }} tipos={tiposPermitidos(esDueno, activa.roles)} />;
}
