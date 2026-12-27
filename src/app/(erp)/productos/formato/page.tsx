/**
 * page.tsx (/productos/formato)
 * ---------------------------------------------------------------
 * PROPÓSITO: Formato de datos de la empresa activa: nombres y código interno.
 *
 * POR QUÉ EXISTE: Une la empresa y el permiso (config.editar) con
 *            PantallaFormato, que solo pinta.
 *
 * DEPENDE DE: components/erp/formato/PantallaFormato.tsx, hooks/useFormatoDatos.ts
 * USADO EN:   ruta /productos/formato (RUTA_FORMATO_DATOS)
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { PantallaFormato } from '@/components/erp/formato/PantallaFormato';
import { PestanasProductos } from '@/components/erp/productos/PestanasProductos';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useFormatoDatos } from '@/hooks/useFormatoDatos';
import { puedeEntrar } from '@/lib/accesoErp';
import type { CambioFormato } from '@/lib/formatoDatos';
import { RUTA_FORMATO_DATOS } from '@/lib/routes';

function Formato({ companyId }: { companyId: string }) {
  const f = useFormatoDatos(companyId);
  const [aviso, setAviso] = useState<string | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  const guardar = async (c: CambioFormato) => {
    if (await f.guardar(c)) setAviso('Formato guardado');
  };
  if (f.error) return <EstadoErp tipo="error" titulo="No fue posible cargar el formato" mensaje={f.error} onReintentar={f.recargar} />;
  if (!f.formato) return <EstadoErp tipo="cargando" />;
  return (
    <>
      <PantallaFormato key={`${f.formato.siguiente}|${f.formato.nombres}`} formato={f.formato} guardando={f.guardando} error={f.errorGuardar} onGuardar={(c) => void guardar(c)} />
      <AvisoErp texto={aviso} onCerrar={cerrarAviso} />
    </>
  );
}

export default function FormatoDatosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!puedeEntrar(RUTA_FORMATO_DATOS, esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no cambia el formato de datos" mensaje="Lo eligen el Dueño y el Gerente." />;
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Formato de datos</h1>
      <PestanasProductos />
      <Formato key={activa.id} companyId={activa.id} />
    </div>
  );
}
