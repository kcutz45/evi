/**
 * page.tsx (/inventario/movimiento)
 * ---------------------------------------------------------------
 * PROPÓSITO: Hacer un ajuste, una merma o un traslado en la empresa
 *            activa, paso a paso. ?tipo=merma ya lo trae elegido.
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos (ajustan: Gerente y
 *            Regente; trasladan: Gerente y Bodeguero; el Dueño todo),
 *            el inventario y el formulario con la pantalla, que solo
 *            pinta. Al confirmar vuelve a Inventario con el aviso. Fase 3.
 *
 * USADO EN:   ruta /inventario/movimiento (RUTA_MOVIMIENTO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { AsistenteMovimiento } from '@/components/erp/inventario/movimiento/AsistenteMovimiento';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { useMovimientoInventario } from '@/hooks/useMovimientoInventario';
import { tiposPermitidos } from '@/lib/movimientoInventario';
import { RUTA_INVENTARIO } from '@/lib/routes';
import type { TipoMovimiento } from '@/types/inventario';

// Se monta cuando ya se sabe la empresa y sus roles: la pestaña
// inicial (?tipo=) depende de ellos.
interface FormularioProps { companyId: string; tipos: TipoMovimiento[]; inicial: TipoMovimiento; yaElegido: boolean; productoId: string | null }

function Formulario({ companyId, tipos, inicial, yaElegido, productoId }: FormularioProps) {
  const router = useRouter();
  const inventario = useInventario(companyId);
  const forma = useMovimientoInventario(companyId, inventario.data, inicial, yaElegido, productoId);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar el inventario" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const seguir = () => {
    void forma.seguir().then((ok) => { if (ok) router.push(`${RUTA_INVENTARIO}?listo=${forma.tipo}`); });
  };
  return (
    <>
      <AsistenteMovimiento datos={inventario.data} forma={forma} tipos={tipos} onSeguir={seguir} />
      <AvisoErp error texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

function Movimiento() {
  const { activa, esDueno } = useEmpresaActual();
  const params = useSearchParams();
  const pedido = params.get('tipo');
  const productoId = params.get('producto');
  if (!activa) return null;
  const tipos = tiposPermitidos(esDueno, activa.roles);
  const inicial = tipos.find((t) => t === pedido) ?? tipos[0];
  if (!inicial) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no mueve inventario" mensaje="Solicite al Dueño, al Gerente o al Bodeguero que lo haga." />;
  }
  return <Formulario key={activa.id} companyId={activa.id} tipos={tipos} inicial={inicial} yaElegido={tipos.some((t) => t === pedido)} productoId={productoId} />;
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function MovimientoPage() {
  return <Suspense><Movimiento /></Suspense>;
}
