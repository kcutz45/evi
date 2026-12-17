/**
 * page.tsx (/compras/que-comprar)
 * ---------------------------------------------------------------
 * PROPÓSITO: «Qué comprar» de la empresa activa: lo que está bajo el
 *            mínimo y el botón para armar el pedido con lo marcado.
 *
 * POR QUÉ EXISTE: Une la empresa y el permiso compra.pedir (Dueño, Gerente
 *            y Bodeguero) con la pantalla, que solo pinta.
 *
 * USADO EN:   ruta /compras/que-comprar (RUTA_QUE_COMPRAR)
 * ---------------------------------------------------------------
 */
'use client';

import { ListaQueComprar } from '@/components/erp/compras/queComprar/ListaQueComprar';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useQueComprar } from '@/hooks/useQueComprar';
import { pideCompras } from '@/lib/proveedores';

function Pantalla({ companyId }: { companyId: string }) {
  const q = useQueComprar(companyId);
  return <ListaQueComprar q={q} />;
}

export default function QueComprarPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!pideCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no hace pedidos" mensaje="Pedile al Dueño, al Gerente o al Bodeguero que revise qué comprar." />;
  }
  return <Pantalla key={activa.id} companyId={activa.id} />;
}
