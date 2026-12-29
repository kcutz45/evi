/**
 * page.tsx (/productos/importar)
 * ---------------------------------------------------------------
 * PROPÓSITO: Ruta de la subida masiva de productos desde Excel.
 *
 * POR QUÉ EXISTE: La pantalla solo pinta; aquí se decide quién entra y si
 *            su rol puede poner precios.
 *
 * DEPENDE DE: hooks/useImportarProductos.ts, PantallaImportar
 * USADO EN:   /productos/importar
 * ---------------------------------------------------------------
 */
'use client';

import { EstadoErp } from '@/components/erp/EstadoErp';
import { PantallaImportar } from '@/components/erp/productos/importar/PantallaImportar';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useImportarProductos } from '@/hooks/useImportarProductos';
import { EDITAN_CATALOGO } from '@/lib/constants';

function Importar({ companyId, conPrecios }: { companyId: string; conPrecios: boolean }) {
  return <PantallaImportar i={useImportarProductos(companyId, conPrecios)} conPrecios={conPrecios} />;
}

export default function ImportarProductosPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => EDITAN_CATALOGO.includes(r))) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no crea productos" mensaje="Solicite al Gerente o al Bodeguero que los suba." />;
  }
  return <Importar key={activa.id} companyId={activa.id} conPrecios={esDueno || activa.roles.some((r) => r === 'gerente' || r === 'permiso:precios.editar')} />;
}
