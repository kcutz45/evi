/**
 * page.tsx (/compras/proveedores)
 * ---------------------------------------------------------------
 * PROPÓSITO: Proveedores de la empresa activa: lista, crear, editar y
 *            archivar.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso proveedores.editar (Dueño
 *            y Gerente) y hooks/useProveedores.ts con la pantalla, que
 *            solo pinta. Fase 3.
 *
 * USADO EN:   ruta /compras/proveedores (RUTA_PROVEEDORES)
 * ---------------------------------------------------------------
 */
'use client';

import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { HojaProveedor } from '@/components/erp/compras/HojaProveedor';
import { ListaProveedores } from '@/components/erp/compras/ListaProveedores';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAbrirNuevoDesdeUrl } from '@/hooks/useAbrirNuevoDesdeUrl';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useSaldosProveedores } from '@/hooks/usePorPagar';
import { useProveedores } from '@/hooks/useProveedores';
import { editaProveedores } from '@/lib/proveedores';
import { RUTA_POR_PAGAR } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';

// undefined = hoja cerrada; null = proveedor nuevo.
type Hoja = Proveedor | null | undefined;

function Proveedores() {
  const { activa, esDueno } = useEmpresaActual();
  const proveedores = useProveedores(activa?.id ?? null);
  const verDeuda = useAccesoErp()(RUTA_POR_PAGAR);
  const deudas = useSaldosProveedores(activa?.id ?? null, verDeuda);
  const [hoja, setHoja] = useState<Hoja>(undefined);
  // ?nuevo=1 (desde el «+» o el buscador): abre la hoja de proveedor nuevo.
  useAbrirNuevoDesdeUrl(() => setHoja(null));
  const [aviso, setAviso] = useState<string | null>(null);
  if (!activa) return null;

  const archivar = (p: Proveedor) => {
    void proveedores.archivar(p.id, !p.archivado).then((error) => setAviso(error ?? (p.archivado ? `${p.nombre} volvió a la lista` : `${p.nombre} quedó archivado`)));
  };
  const listo = (p: Proveedor) => {
    setAviso(hoja ? `Guardamos los cambios de ${p.nombre}` : `${p.nombre} ya está en sus proveedores`);
    setHoja(undefined);
  };
  return (
    <>
      <ListaProveedores proveedores={proveedores.data} deudas={deudas} isLoading={proveedores.isLoading} error={proveedores.error}
        puedeEditar={editaProveedores(esDueno, activa.roles)} onNuevo={() => setHoja(null)} onEditar={setHoja} onArchivar={archivar} />
      {hoja !== undefined && (
        <HojaProveedor key={hoja?.id ?? 'nuevo'} proveedor={hoja} enviando={proveedores.enviando}
          onGuardar={(d) => proveedores.guardar(hoja?.id ?? null, d)} onListo={listo} onCerrar={() => setHoja(undefined)}
          existentes={proveedores.data} onUsarExistente={setHoja} textoUsar="Abrir ese" usaArchivados />
      )}
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function ProveedoresPage() {
  return <Suspense><Proveedores /></Suspense>;
}
