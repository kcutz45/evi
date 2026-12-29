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
import { useMemo, useState } from 'react';
import { HojaFaltantes } from '@/components/erp/compras/faltantes/HojaFaltantes';
import { HojaCerrarPedido } from '@/components/erp/compras/pedidos/HojaCerrarPedido';
import { PantallaEnRuta } from '@/components/erp/compras/enRuta/PantallaEnRuta';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { usePedidos } from '@/hooks/usePedidos';
import { useProveedores } from '@/hooks/useProveedores';
import { comprasEnRutaDe } from '@/lib/enRutaDesdePedidos';
import { anulaCompras, pideCompras, recibeCompras, revisaCompras } from '@/lib/proveedores';
import { rutaPedidoDistinto, rutaRecibirPedido } from '@/lib/routes';
import type { Rubro } from '@/types/erp';
import type { Pedido } from '@/types/pedidos';

type Permisos = { recibe: boolean; revisa: boolean; cierra: boolean; pide: boolean };

function Pantalla({ companyId, rubro, permisos }: { companyId: string; rubro: Rubro; permisos: Permisos }) {
  const router = useRouter();
  const proveedores = useProveedores(companyId);
  const pedidos = usePedidos(companyId, proveedores.data);
  const [cerrando, setCerrando] = useState<Pedido | null>(null);
  const compras = useMemo(() => comprasEnRutaDe(pedidos.data, pedidos.porVariante), [pedidos.data, pedidos.porVariante]);
  // Revisar necesita la función de la base (60_compra_en_ruta.sql).
  const conSeguimiento = pedidos.data.some((p) => p.seguimiento);
  const acciones = {
    ...permisos, revisa: permisos.revisa && conSeguimiento,
    onAbrir: (id: string, distinto: boolean) => router.push(distinto ? rutaPedidoDistinto(id) : rutaRecibirPedido(id)),
    onCerrar: (id: string) => setCerrando(pedidos.data.find((p) => p.id === id) ?? null),
  };
  return (
    <>
      <PantallaEnRuta compras={compras} hoy={pedidos.hoy} isLoading={pedidos.isLoading} error={pedidos.error}
        acciones={acciones} puedePedir={permisos.pide} onReintentar={pedidos.recargar} />
      {cerrando?.seguimiento?.resuelveFaltantes && (
        <HojaFaltantes companyId={companyId} rubro={rubro} pedido={cerrando} porVariante={pedidos.porVariante} onGuardado={pedidos.recargar} onCerrar={() => setCerrando(null)} />
      )}
      {cerrando && !cerrando.seguimiento?.resuelveFaltantes && (
        <HojaCerrarPedido pedido={cerrando} cerrando={pedidos.cerrando} error={pedidos.errorCerrar}
          onCerrarPedido={(m) => pedidos.cerrar(cerrando, m)} onCerrar={() => { setCerrando(null); pedidos.limpiarErrorCerrar(); }} />
      )}
    </>
  );
}

export default function EnCaminoPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const { roles } = activa;
  const pide = pideCompras(esDueno, roles);
  return <Pantalla key={activa.id} companyId={activa.id} rubro={activa.rubro}
    permisos={{ recibe: recibeCompras(esDueno, roles), revisa: revisaCompras(esDueno, roles), cierra: pide && anulaCompras(esDueno, roles), pide }} />;
}
