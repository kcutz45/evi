/**
 * page.tsx (/productos/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: Ficha de un producto de la empresa activa, con sus precios
 *            por lista y escala.
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (precios: Dueño y
 *            Gerente; catálogo), la ficha, las listas y las categorías
 *            con la pantalla, que solo pinta. Fase 2b de docs/ERP_APP.md.
 *
 * USADO EN:   ruta /productos/<id> (rutaProducto)
 * ---------------------------------------------------------------
 */
'use client';

import { useParams } from 'next/navigation';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { FichaProducto } from '@/components/erp/precios/FichaProducto';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useFichaProducto } from '@/hooks/useFichaProducto';
import { useListasPrecios } from '@/hooks/useListasPrecios';
import { EDITAN_CATALOGO } from '@/lib/constants';

export default function FichaProductoPage() {
  const { id } = useParams<{ id: string }>();
  const { activa, esDueno } = useEmpresaActual();
  const ficha = useFichaProducto(activa?.id ?? null, id);
  const listas = useListasPrecios(activa?.id ?? null);
  const categorias = useCategorias(activa?.id ?? null);
  if (!activa) return null;

  // Solo la primera carga muestra "Cargando…"; al guardar se recarga sin parpadeo.
  if ((ficha.isLoading && !ficha.data) || (listas.isLoading && listas.data.length === 0)) return <EstadoErp tipo="cargando" />;
  const error = ficha.error ?? listas.error;
  if (error) return <EstadoErp tipo="error" titulo="No pudimos cargar el producto" mensaje={error} />;
  if (!ficha.data) {
    return <EstadoErp tipo="sin-empresa" titulo="No encontramos ese producto" mensaje="Puede que sea de otra empresa. Volvé a Productos." />;
  }
  return (
    <FichaProducto ficha={ficha.data} listas={listas.data} categorias={categorias.data}
      puedeEditarPrecios={esDueno || activa.roles.includes('gerente')} onGuardar={ficha.guardarPrecios}
      puedeEditarCatalogo={esDueno || activa.roles.some((r) => EDITAN_CATALOGO.includes(r))} onCategoria={ficha.cambiarCategoria}
      onNuevoCodigo={ficha.nuevoCodigo} onQuitarCodigo={ficha.sinCodigo} onSabores={ficha.nuevosSabores} />
  );
}
