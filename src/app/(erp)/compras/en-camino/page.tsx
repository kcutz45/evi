/**
 * page.tsx (/compras/en-camino)
 * ---------------------------------------------------------------
 * PROPÓSITO: «En camino» de la empresa activa: los pedidos que todavía
 *            no llegan, con su seguimiento y el botón para recibirlos.
 *
 * POR QUÉ EXISTE: Une la empresa, los proveedores, los pedidos y el
 *            permiso compra.recibir con la pantalla, que solo pinta.
 *
 * USADO EN:   ruta /compras/en-camino (RUTA_EN_CAMINO)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaEnCamino } from '@/components/erp/compras/enCamino/PantallaEnCamino';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { usePedidos } from '@/hooks/usePedidos';
import { useProveedores } from '@/hooks/useProveedores';
import { pideCompras, recibeCompras } from '@/lib/proveedores';

function Pantalla({ companyId, puedeRecibir, puedePedir }: { companyId: string; puedeRecibir: boolean; puedePedir: boolean }) {
  const proveedores = useProveedores(companyId);
  const pedidos = usePedidos(companyId, proveedores.data);
  return <PantallaEnCamino pedidos={pedidos} puedeRecibir={puedeRecibir} puedePedir={puedePedir} />;
}

export default function EnCaminoPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  return <Pantalla key={activa.id} companyId={activa.id} puedeRecibir={recibeCompras(esDueno, activa.roles)}
    puedePedir={pideCompras(esDueno, activa.roles)} />;
}
