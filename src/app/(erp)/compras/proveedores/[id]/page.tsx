/**
 * page.tsx (/compras/proveedores/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: Ficha de un proveedor de la empresa activa.
 *
 * POR QUÉ EXISTE: Une los permisos, el proveedor, su cuenta y la hoja de edición con la pantalla, que solo pinta.
 *
 * DEPENDE DE: useProveedores, useCuentaProveedor, PantallaProveedor, HojaProveedor
 * USADO EN:   ruta /compras/proveedores/<id> (rutaProveedor, rutaCuentaProveedor)
 * ---------------------------------------------------------------
 */
'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { HojaProveedor } from '@/components/erp/compras/HojaProveedor';
import { PantallaProveedor } from '@/components/erp/compras/proveedor/PantallaProveedor';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useCuentaProveedor } from '@/hooks/useCuentaProveedor';
import { useFaltantesProveedor } from '@/hooks/useFaltantes';
import { useProveedores } from '@/hooks/useProveedores';
import { anulaCompras, editaProveedores } from '@/lib/proveedores';
import { RUTA_COMPRA_DIRECTA, RUTA_POR_PAGAR, VER_POR_PAGAR } from '@/lib/routes';

function Ficha({ companyId, empresaNombre, proveedorId, esDueno, puedeEditar, puedeDeshacer }: {
  companyId: string; empresaNombre: string; proveedorId: string; esDueno: boolean; puedeEditar: boolean; puedeDeshacer: boolean;
}) {
  const puede = useAccesoErp();
  const puedePagar = puede(RUTA_POR_PAGAR);
  const proveedores = useProveedores(companyId);
  const cuenta = useCuentaProveedor(companyId, proveedorId, puedePagar);
  const faltantes = useFaltantesProveedor(companyId, proveedorId, puedePagar);
  const inicial = useSearchParams().get('ver') === VER_POR_PAGAR ? VER_POR_PAGAR : 'resumen';
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const p = proveedores.data.find((x) => x.id === proveedorId);
  if (proveedores.isLoading && !p) return <EstadoErp tipo="cargando" />;
  if (proveedores.error && !p) return <EstadoErp tipo="error" titulo="No fue posible cargar el proveedor" mensaje={proveedores.error} onReintentar={proveedores.recargar} />;
  if (!p) return <EstadoErp tipo="error" titulo="No encontramos ese proveedor" mensaje="Vuelva a Proveedores y selecciónelo de nuevo." />;
  const archivar = () => {
    void proveedores.archivar(p.id, !p.archivado).then((error) => setAviso(error ?? (p.archivado ? 'Proveedor recuperado.' : 'Proveedor archivado.')));
  };
  return (
    <>
      <PantallaProveedor companyId={companyId} empresaNombre={empresaNombre} proveedor={p} cuenta={cuenta} faltantes={faltantes} puedeDeshacer={puedeDeshacer} inicial={inicial}
        puedePagar={puedePagar} puedeComprar={puede(RUTA_COMPRA_DIRECTA)} esDueno={esDueno}
        onEditar={puedeEditar ? () => setEditando(true) : undefined} onArchivar={puedeEditar ? archivar : undefined} />
      {editando && (
        <HojaProveedor proveedor={p} enviando={proveedores.enviando} existentes={proveedores.data} onGuardar={(d) => proveedores.guardar(p.id, d)}
          onListo={() => { setEditando(false); setAviso('Cambios guardados.'); }} onCerrar={() => setEditando(false)} />
      )}
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </>
  );
}

export default function ProveedorPage() {
  const { id } = useParams<{ id: string }>();
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  // useSearchParams pide un límite de Suspense en Next 14.
  return (
    <Suspense fallback={<EstadoErp tipo="cargando" />}>
      <Ficha key={`${activa.id}|${id}`} companyId={activa.id} empresaNombre={activa.nombre} proveedorId={id}
        esDueno={esDueno || activa.roles.includes('dueno')} puedeEditar={editaProveedores(esDueno, activa.roles)} puedeDeshacer={anulaCompras(esDueno, activa.roles)} />
    </Suspense>
  );
}
