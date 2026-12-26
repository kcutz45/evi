/**
 * page.tsx (/compras)
 * ---------------------------------------------------------------
 * PROPÓSITO: Resumen de Compras con dos pestañas: «Entregas»
 *            (recepciones y panel rápido) y «Pedidos» (calendario,
 *            lista por llegar y ticket para mandar por WhatsApp).
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 101): «Pedidos a proveedores» salió
 *            del menú lateral para simplificar Compras a 3 entradas.
 *
 * DEPENDE DE: hooks/useCompras.ts, hooks/useCalendarioPedidos.ts,
 *             hooks/usePedidos.ts, components/erp/compras/*
 * USADO EN:   ruta /compras (RUTA_COMPRAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { HojaProveedor } from '@/components/erp/compras/HojaProveedor';
import { ListaCompras } from '@/components/erp/compras/ListaCompras';
import { CalendarioPedidos } from '@/components/erp/compras/pedidos/CalendarioPedidos';
import { HojaCerrarPedido } from '@/components/erp/compras/pedidos/HojaCerrarPedido';
import { HojaMandarPedido } from '@/components/erp/compras/pedidos/HojaMandarPedido';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { Segmentado } from '@/components/erp/Segmentado';
import { useCalendarioPedidos } from '@/hooks/useCalendarioPedidos';
import { useCompras } from '@/hooks/useCompras';
import { usePedidos } from '@/hooks/usePedidos';
import { editaProveedores, facturaCompras, pideCompras, recibeCompras } from '@/lib/proveedores';
import type { Proveedor } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';

type Pestana = 'entregas' | 'pedidos';

function TabPedidos({ companyId, empresa, esDueno, roles, onAviso }: {
  companyId: string; empresa: string; esDueno: boolean; roles: string[]; onAviso: (texto: string) => void;
}) {
  const calendario = useCalendarioPedidos(companyId);
  const pedidos = usePedidos(companyId, calendario.proveedores);
  const [editando, setEditando] = useState<Proveedor | null>(null);
  const [cerrando, setCerrando] = useState<Pedido | null>(null);
  const [mandando, setMandando] = useState<Pedido | null>(null);
  return (
    <>
      <CalendarioPedidos c={calendario} p={pedidos} puedeEditar={editaProveedores(esDueno, roles)}
        puedePedir={pideCompras(esDueno, roles)} puedeRecibir={recibeCompras(esDueno, roles)}
        onEditar={setEditando} onCerrar={setCerrando} onMandar={setMandando} />
      {editando && (
        <HojaProveedor key={editando.id} proveedor={editando} enviando={calendario.enviando}
          onGuardar={(d) => calendario.guardar(editando.id, d)} onListo={(p) => { onAviso(`Guardamos los días de ${p.nombre}`); setEditando(null); }}
          onCerrar={() => setEditando(null)} existentes={calendario.proveedores} />
      )}
      {cerrando && (
        <HojaCerrarPedido pedido={cerrando} cerrando={pedidos.cerrando} error={pedidos.errorCerrar}
          onCerrarPedido={(m) => pedidos.cerrar(cerrando, m)} onCerrar={() => { setCerrando(null); pedidos.limpiarErrorCerrar(); }} />
      )}
      {mandando && (
        <HojaMandarPedido key={mandando.id} pedido={mandando}
          proveedor={calendario.proveedores.find((x) => x.id === mandando.proveedorId)}
          porVariante={pedidos.porVariante} empresa={empresa} nuevo={false} onCerrar={() => setMandando(null)} />
      )}
    </>
  );
}

function Compras() {
  const { activa, esDueno } = useEmpresaActual();
  const params = useSearchParams();
  const [tab, setTab] = useState<Pestana>(() => (params.get('tab') === 'pedidos' ? 'pedidos' : 'entregas'));
  const compras = useCompras(activa?.id ?? null);
  const listo = params.get('listo');
  const [aviso, setAviso] = useState<string | null>(listo === 'recepcion' ? 'Recepción guardada: ya está en el inventario' : null);
  if (!activa) return null;
  return (
    <div className="flex flex-col gap-3.5">
      <Segmentado etiqueta="Vista de compras" valor={tab} onCambiar={setTab} opciones={[
        { valor: 'entregas', texto: 'Entregas' },
        { valor: 'pedidos', texto: 'Pedidos' },
      ]} />
      {tab === 'entregas' ? (
        <ListaCompras recepciones={compras.data.recepciones} proveedores={compras.data.proveedores.filter((p) => !p.archivado).length}
          isLoading={compras.isLoading} error={compras.error}
          puedeComprar={pideCompras(esDueno, activa.roles)} puedeRecibir={recibeCompras(esDueno, activa.roles)} puedeFacturar={facturaCompras(esDueno, activa.roles)} />
      ) : (
        <TabPedidos companyId={activa.id} empresa={activa.nombre} esDueno={esDueno} roles={activa.roles} onAviso={setAviso} />
      )}
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </div>
  );
}

export default function ComprasPage() {
  return <Suspense><Compras /></Suspense>;
}
