/**
 * page.tsx (/productos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Catálogo de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa activa y sus permisos con
 *            useProductos y se lo pasa a la lista, que solo pinta. Si
 *            llega ?nuevo=<id> (desde "Nuevo producto") resalta ese
 *            producto y muestra el aviso "✓ Producto creado".
 *
 * USADO EN:   ruta /productos
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { ListaProductos } from '@/components/erp/productos/ListaProductos';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCategorias } from '@/hooks/useCategorias';
import { useExistenciasPorProducto } from '@/hooks/useInventario';
import { useProductos } from '@/hooks/useProductos';
import { useVeExistencias } from '@/hooks/useVeExistencias';
import { useVista } from '@/hooks/useVista';
import { EDITAN_CATALOGO } from '@/lib/constants';


function Productos() {
  const { activa, esDueno } = useEmpresaActual();
  const categorias = useCategorias(activa?.id ?? null);
  const productos = useProductos(activa?.id ?? null, categorias.data);
  // Sin permiso no se piden: la lista queda sin existencias, no «Agotado».
  const existencias = useExistenciasPorProducto(useVeExistencias() ? activa?.id ?? null : null);
  const { vista, elegir } = useVista('productos', 'lista');
  const [agrupar, setAgrupar] = useState(false);
  const nuevoId = useSearchParams().get('nuevo');
  const [aviso, setAviso] = useState<string | null>(nuevoId ? 'Producto creado' : null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  const puedeEditar = esDueno || Boolean(activa?.roles.some((r) => EDITAN_CATALOGO.includes(r)));

  const archivar = (id: string, archivarlo: boolean) => {
    productos.archivar(id, archivarlo)
      .then(() => setAviso(archivarlo ? 'Producto archivado' : 'Producto recuperado'))
      .catch((err: unknown) => setAviso(err instanceof Error ? err.message : 'No se pudo.'));
  };

  return (
    <>
      <ListaProductos
        total={productos.data.filter((p) => p.archivado === productos.filtro.archivados).length}
        productos={productos.filtrados}
        categorias={categorias.data}
        filtro={productos.filtro}
        isLoading={productos.isLoading}
        error={productos.error}
        existencias={existencias}
        puedeEditar={puedeEditar}
        nuevoId={nuevoId}
        vista={vista}
        onVista={elegir}
        agrupar={agrupar}
        onAgrupar={setAgrupar}
        onFiltro={productos.cambiarFiltro}
        onReintentar={productos.recargar}
        onArchivar={archivar}
      />
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function ProductosPage() {
  return <Suspense><Productos /></Suspense>;
}
