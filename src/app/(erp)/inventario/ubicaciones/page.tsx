/**
 * page.tsx (/inventario/ubicaciones)
 * ---------------------------------------------------------------
 * PROPÓSITO: Bodegas y tiendas de la empresa activa.
 *
 * POR QUÉ EXISTE: Es donde se crean los lugares que después se eligen al
 *            comprar, trasladar y vender.
 *
 * USADO EN:   ruta /inventario/ubicaciones (RUTA_UBICACIONES)
 * ---------------------------------------------------------------
 */
'use client';

import { Warehouse } from 'lucide-react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { CabeceraPantalla } from '@/components/erp/CabeceraPantalla';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { ListaUbicaciones } from '@/components/erp/inventario/ListaUbicaciones';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useUbicaciones } from '@/hooks/useUbicaciones';
import { CONFIGURAN_UBICACIONES } from '@/lib/constants';
import { RUTA_INVENTARIO } from '@/lib/routes';

function Ubicaciones({ companyId }: { companyId: string }) {
  const d = useUbicaciones(companyId);
  if (d.error) return <EstadoErp tipo="error" titulo="No fue posible cargar las bodegas y tiendas" mensaje={d.error} onReintentar={d.recargar} />;
  return (
    <div className="flex flex-col gap-5">
      <CabeceraPantalla volver={{ href: RUTA_INVENTARIO, texto: 'Inventario' }} Icon={Warehouse} titulo="Bodegas y tiendas" frase="Los lugares donde guarda y vende su mercadería." numeros={[]} />
      <ListaUbicaciones d={d} />
      <AvisoErp error texto={d.errorEnvio} onCerrar={d.cerrarError} />
    </div>
  );
}

export default function UbicacionesPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => CONFIGURAN_UBICACIONES.includes(r))) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no configura las bodegas" mensaje="Las bodegas y tiendas las configura el Dueño o el Gerente." />;
  }
  return <Ubicaciones key={activa.id} companyId={activa.id} />;
}
