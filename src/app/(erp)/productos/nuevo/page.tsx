/**
 * page.tsx (/productos/nuevo)
 * ---------------------------------------------------------------
 * PROPÓSITO: Asistente "Nuevo producto" de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (catálogo y precios) y
 *            las unidades con el asistente, que solo pinta. Al crear,
 *            vuelve a /productos?nuevo=<id> para resaltarlo.
 *
 * USADO EN:   ruta /productos/nuevo (RUTA_PRODUCTO_NUEVO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { AsistenteProducto } from '@/components/erp/productos/AsistenteProducto';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useNuevoProducto } from '@/hooks/useNuevoProducto';
import { useUnidades } from '@/hooks/useUnidades';
import { EDITAN_CATALOGO } from '@/lib/constants';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import type { Empresa } from '@/types/erp';


function Asistente({ empresa, conPrecios }: { empresa: Empresa; conPrecios: boolean }) {
  const router = useRouter();
  const asistente = useNuevoProducto(empresa.id, conPrecios);
  const unidades = useUnidades();
  // Si las categorías fallan, se crea igual sin categoría.
  const categorias = useCategorias(empresa.id);
  if (unidades.isLoading) return <EstadoErp tipo="cargando" />;
  if (unidades.error) return <EstadoErp tipo="error" titulo="No pudimos cargar las unidades" mensaje={unidades.error} />;
  return (
    <AsistenteProducto asistente={asistente} unidades={unidades.data} categorias={categorias.data} conPrecios={conPrecios}
      onCreado={(id) => router.push(`${RUTA_PRODUCTOS}?nuevo=${id}`)} />
  );
}

export default function NuevoProductoPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const puedeCatalogo = esDueno || activa.roles.some((r) => EDITAN_CATALOGO.includes(r));
  if (!puedeCatalogo) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no crea productos" mensaje="Pedile al Gerente o al Bodeguero que lo agregue." />;
  }
  // key: si cambia la empresa activa, el asistente empieza de cero.
  return <Asistente key={activa.id} empresa={activa} conPrecios={esDueno || activa.roles.includes('gerente')} />;
}
