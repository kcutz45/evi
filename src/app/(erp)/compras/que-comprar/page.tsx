/**
 * page.tsx (/compras/que-comprar)
 * ---------------------------------------------------------------
 * PROPÓSITO: Recomendación de compras de la empresa activa: lo que
 *            falta, por urgencia o por proveedor, y los botones para
 *            llevarlo a un pedido o a una compra.
 *
 * POR QUÉ EXISTE: Une la empresa y el permiso compra.pedir (Dueño, Gerente
 *            y Bodeguero) con la pantalla, que solo pinta.
 *
 * USADO EN:   ruta /compras/que-comprar (RUTA_QUE_COMPRAR)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { PantallaRecomendacion } from '@/components/erp/compras/recomendacion/PantallaRecomendacion';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useRecomendacionCompras } from '@/hooks/useRecomendacionCompras';
import { facturaCompras, pideCompras, recibeCompras } from '@/lib/proveedores';

function Pantalla({ companyId, puedeComprar }: { companyId: string; puedeComprar: boolean }) {
  const router = useRouter();
  const r = useRecomendacionCompras(companyId);
  return (
    <PantallaRecomendacion items={r.items} cantidades={r.cantidades} excluidos={r.excluidos} isLoading={r.isLoading} error={r.error}
      puedeComprar={puedeComprar} onCantidad={r.cambiarCantidad} onQuitar={r.quitar} onReintentar={r.recargar}
      onArmarPedido={(items, proveedorId) => router.push(r.hrefPedido(items, proveedorId))}
      onComprarAhora={(items, proveedorId) => router.push(r.hrefCompra(items, proveedorId))} />
  );
}

export default function QueComprarPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!pideCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no hace pedidos" mensaje="Solicite al Dueño, al Gerente o al Bodeguero que revise qué comprar." />;
  }
  // «Comprar ahora» lleva a Nueva compra, que pide recibir y registrar compras.
  const puedeComprar = recibeCompras(esDueno, activa.roles) && facturaCompras(esDueno, activa.roles);
  return <Pantalla key={activa.id} companyId={activa.id} puedeComprar={puedeComprar} />;
}
