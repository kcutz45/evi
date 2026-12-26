/**
 * page.tsx (/compras/en-camino)
 * ---------------------------------------------------------------
 * PROPÓSITO: «En ruta» de la empresa activa: los pedidos que todavía
 *            no llegan, con filtros por llegada y el botón para recibirlos.
 *
 * POR QUÉ EXISTE: Une la empresa, los proveedores, los pedidos y el
 *            permiso compra.recibir con la pantalla, que solo pinta.
 *
 * USADO EN:   ruta /compras/en-camino (RUTA_EN_CAMINO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { PantallaEnRuta } from '@/components/erp/compras/enRuta/PantallaEnRuta';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { usePedidos } from '@/hooks/usePedidos';
import { useProveedores } from '@/hooks/useProveedores';
import { comprasEnRutaDe } from '@/lib/enRutaDesdePedidos';
import { pideCompras, recibeCompras } from '@/lib/proveedores';
import { rutaRecibirPedido } from '@/lib/routes';

function Pantalla({ companyId, puedeRecibir, puedePedir }: { companyId: string; puedeRecibir: boolean; puedePedir: boolean }) {
  const router = useRouter();
  const proveedores = useProveedores(companyId);
  const pedidos = usePedidos(companyId, proveedores.data);
  const compras = useMemo(() => comprasEnRutaDe(pedidos.data, pedidos.porVariante), [pedidos.data, pedidos.porVariante]);
  return (
    <PantallaEnRuta compras={compras} hoy={pedidos.hoy} isLoading={pedidos.isLoading} error={pedidos.error}
      onRecibir={puedeRecibir ? (id, distinto) => router.push(distinto ? `${rutaRecibirPedido(id)}&distinto=1` : rutaRecibirPedido(id)) : null} puedePedir={puedePedir} onReintentar={pedidos.recargar} />
  );
}

export default function EnCaminoPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  return <Pantalla key={activa.id} companyId={activa.id} puedeRecibir={recibeCompras(esDueno, activa.roles)}
    puedePedir={pideCompras(esDueno, activa.roles)} />;
}
