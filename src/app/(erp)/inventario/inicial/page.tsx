/**
 * page.tsx (/inventario/inicial)
 * ---------------------------------------------------------------
 * PROPÓSITO: Cargar el inventario inicial de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso inventario.inicial
 *            (Dueño y Gerente), los productos y el formulario
 *            (useInventarioInicial) con la pantalla, que solo pinta. Al
 *            confirmar vuelve a Inventario con el aviso. Fase 3.
 *
 * USADO EN:   ruta /inventario/inicial (RUTA_INVENTARIO_INICIAL)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { InventarioInicial } from '@/components/erp/inventario/InventarioInicial';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { useInventarioInicial } from '@/hooks/useInventarioInicial';
import { CARGAN_INVENTARIO } from '@/lib/constants';
import { RUTA_INVENTARIO } from '@/lib/routes';

export default function InventarioInicialPage() {
  const router = useRouter();
  const { activa, esDueno } = useEmpresaActual();
  const inventario = useInventario(activa?.id ?? null);
  const { productos, ubicaciones, existencias } = inventario.data;
  const forma = useInventarioInicial(activa?.id ?? null, productos, existencias, ubicaciones[0]?.id ?? '');
  if (!activa) return null;
  if (!esDueno && !activa.roles.some((r) => CARGAN_INVENTARIO.includes(r))) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no carga inventario inicial" mensaje="Solicite al Dueño o al Gerente que lo cargue." />;
  }
  if (inventario.isLoading && productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const confirmar = () => {
    void forma.confirmar().then((ok) => { if (ok) router.push(`${RUTA_INVENTARIO}?listo=inicial`); });
  };
  return (
    <>
      <InventarioInicial productos={productos} existencias={existencias} ubicaciones={ubicaciones} ubicacion={forma.ubicacion} lineas={forma.lineas}
        faltas={forma.faltas} avisos={forma.avisos} intento={forma.intento} total={forma.total} enviando={forma.enviando}
        onUbicacion={forma.setUbicacion} onAgregar={forma.agregar} onCambiar={forma.cambiar} onQuitar={forma.quitar} onRevisar={forma.revisarTodo} onConfirmar={confirmar} />
      <AvisoErp error texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}
