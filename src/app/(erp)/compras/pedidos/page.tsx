/**
 * page.tsx (/compras/pedidos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Pedidos de la empresa activa: lo de hoy, los pedidos por
 *            llegar (recibir, mandar por WhatsApp o cerrar), la semana y los proveedores sin
 *            día fijo, con la ficha del proveedor para ponerle sus días.
 *
 * POR QUÉ EXISTE: Une la empresa, los permisos y los hooks
 *            useCalendarioPedidos y usePedidos con la pantalla, que solo
 *            pinta (docs/ERP_PEDIDOS.md, pasos A y D).
 *
 * USADO EN:   ruta /compras/pedidos (RUTA_PEDIDOS)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { HojaProveedor } from '@/components/erp/compras/HojaProveedor';
import { CalendarioPedidos } from '@/components/erp/compras/pedidos/CalendarioPedidos';
import { HojaCerrarPedido } from '@/components/erp/compras/pedidos/HojaCerrarPedido';
import { HojaMandarPedido } from '@/components/erp/compras/pedidos/HojaMandarPedido';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCalendarioPedidos } from '@/hooks/useCalendarioPedidos';
import { usePedidosArmados } from '@/hooks/usePedidoArmado';
import { usePedidos } from '@/hooks/usePedidos';
import { editaProveedores, pideCompras, recibeCompras } from '@/lib/proveedores';
import { RUTA_PEDIDOS } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';

const AVISO_LISTO: Record<string, string> = {
  armado: 'Pedido guardado. Continúelo desde «Sin enviar».',
  pedido: 'Guardamos el pedido. Cuando llegue, presione «Recibir».',
};

// Recién guardado (?mandar=ID) la hoja para mandarlo se abre sola; al
// cerrarla se quita de la dirección para que recargar no la vuelva a abrir.
function useMandar() {
  const router = useRouter();
  const recien = useSearchParams().get('mandar');
  const [id, setId] = useState<string | null>(recien);
  const cerrar = () => {
    setId(null);
    if (recien) router.replace(RUTA_PEDIDOS, { scroll: false });
  };
  return { id, recien, abrir: (p: Pedido) => setId(p.id), cerrar };
}

function Pedidos() {
  const { activa, esDueno } = useEmpresaActual();
  const calendario = useCalendarioPedidos(activa?.id ?? null);
  const pedidos = usePedidos(activa?.id ?? null, calendario.proveedores, true);
  const puedePedir = pideCompras(esDueno, activa?.roles ?? []);
  const armados = usePedidosArmados(activa?.id ?? null, puedePedir);
  const listo = useSearchParams().get('listo');
  const mandar = useMandar();
  const [editando, setEditando] = useState<Proveedor | null>(null);
  const [cerrando, setCerrando] = useState<Pedido | null>(null);
  const [aviso, setAviso] = useState<string | null>(listo && !mandar.recien ? AVISO_LISTO[listo] ?? null : null);
  if (!activa) return null;
  const mandando = pedidos.data.find((p) => p.id === mandar.id);
  const guardado = (p: Proveedor) => {
    setAviso(`Guardamos los días de ${p.nombre}`);
    setEditando(null);
  };
  return (
    <>
      <CalendarioPedidos c={calendario} p={pedidos} armados={armados} puedeEditar={editaProveedores(esDueno, activa.roles)} puedePedir={puedePedir}
        puedeRecibir={recibeCompras(esDueno, activa.roles)} onEditar={setEditando} onCerrar={setCerrando} onMandar={mandar.abrir} />
      {editando && (
        <HojaProveedor key={editando.id} proveedor={editando} enviando={calendario.enviando}
          onGuardar={(d) => calendario.guardar(editando.id, d)} onListo={guardado} onCerrar={() => setEditando(null)}
          existentes={calendario.proveedores} />
      )}
      {cerrando && (
        <HojaCerrarPedido pedido={cerrando} cerrando={pedidos.cerrando} error={pedidos.errorCerrar}
          onCerrarPedido={(m) => pedidos.cerrar(cerrando, m)} onCerrar={() => { setCerrando(null); pedidos.limpiarErrorCerrar(); }} />
      )}
      {mandando && (
        <HojaMandarPedido key={mandando.id} pedido={mandando} proveedor={calendario.proveedores.find((x) => x.id === mandando.proveedorId)}
          porVariante={pedidos.porVariante} empresa={activa.nombre} nuevo={mandando.id === mandar.recien} onCerrar={mandar.cerrar} />
      )}
      <AvisoErp texto={armados.enviando ? null : armados.error ?? aviso} onCerrar={() => { setAviso(null); armados.cerrarError(); }} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function PedidosPage() {
  return <Suspense><Pedidos /></Suspense>;
}
