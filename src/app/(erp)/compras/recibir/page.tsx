/**
 * page.tsx (/compras/recibir)
 * ---------------------------------------------------------------
 * PROPÓSITO: Recibir mercadería en la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso compra.recibir (Dueño,
 *            Gerente y Bodeguero), los productos, los proveedores y el
 *            asistente (useRecepcion) con la pantalla, que solo pinta. Al
 *            guardar vuelve a Compras con el aviso. Fase 3.
 *
 * USADO EN:   ruta /compras/recibir (RUTA_RECIBIR)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { AsistenteRecepcion } from '@/components/erp/compras/recepcion/AsistenteRecepcion';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { useProveedores } from '@/hooks/useProveedores';
import { useRecepcion } from '@/hooks/useRecepcion';
import { editaProveedores, recibeCompras } from '@/lib/proveedores';
import { RUTA_COMPRAS } from '@/lib/routes';

function Formulario({ companyId, puedeCrear }: { companyId: string; puedeCrear: boolean }) {
  const router = useRouter();
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const forma = useRecepcion(companyId, inventario.data, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los productos" mensaje={inventario.error} />;

  const seguir = () => {
    void forma.seguir().then((ok) => { if (ok) router.push(`${RUTA_COMPRAS}?listo=recepcion`); });
  };
  return (
    <>
      <AsistenteRecepcion datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear} onSeguir={seguir} />
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

export default function RecibirPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!recibeCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no recibe mercadería" mensaje="Pedile al Dueño, al Gerente o al Bodeguero que la reciba." />;
  }
  return <Formulario key={activa.id} companyId={activa.id} puedeCrear={editaProveedores(esDueno, activa.roles)} />;
}
