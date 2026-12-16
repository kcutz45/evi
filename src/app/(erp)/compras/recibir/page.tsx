/**
 * page.tsx (/compras/recibir)
 * ---------------------------------------------------------------
 * PROPÓSITO: Recibir mercadería en la empresa activa; con ?pedido=ID,
 *            recibir ese pedido (ya trae el proveedor y lo que falta).
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso compra.recibir (Dueño,
 *            Gerente y Bodeguero), los productos, los proveedores, el
 *            pedido y el asistente (useRecepcion) con la pantalla, que
 *            solo pinta. Al guardar vuelve a Compras con el aviso. Fase 3
 *            y docs/ERP_PEDIDOS.md, paso D.
 *
 * USADO EN:   ruta /compras/recibir (RUTA_RECIBIR)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { AsistenteRecepcion } from '@/components/erp/compras/recepcion/AsistenteRecepcion';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { usePedido } from '@/hooks/usePedidos';
import { useProveedores } from '@/hooks/useProveedores';
import { useRecepcion } from '@/hooks/useRecepcion';
import { useRecepcionesRecientes } from '@/hooks/useRecepcionesRecientes';
import { estaAbierto, TEXTO_ESTADO_PEDIDO } from '@/lib/pedidos';
import { editaProveedores, recibeCompras } from '@/lib/proveedores';
import { RUTA_COMPRAS } from '@/lib/routes';
import type { Pedido } from '@/types/pedidos';

interface FormularioProps {
  companyId: string;
  puedeCrear: boolean;
  pedido: Pedido | null;
}

function Formulario({ companyId, puedeCrear, pedido }: FormularioProps) {
  const router = useRouter();
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const forma = useRecepcion(companyId, inventario.data, proveedores.data, pedido);
  const recientes = useRecepcionesRecientes(companyId, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  const seguir = () => {
    void forma.seguir().then((ok) => { if (ok) router.push(`${RUTA_COMPRAS}?listo=recepcion`); });
  };
  return (
    <>
      <AsistenteRecepcion datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear} recientes={recientes} onSeguir={seguir} />
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

// Con ?pedido=ID espera el pedido y revisa que siga abierto.
function ConPedido({ companyId, puedeCrear }: Omit<FormularioProps, 'pedido'>) {
  const pedidoId = useSearchParams().get('pedido');
  const pedido = usePedido(companyId, pedidoId);
  if (!pedidoId) return <Formulario companyId={companyId} puedeCrear={puedeCrear} pedido={null} />;
  if (pedido.isLoading && !pedido.data) return <EstadoErp tipo="cargando" />;
  if (pedido.error) return <EstadoErp tipo="error" titulo="No pudimos cargar el pedido" mensaje={pedido.error} onReintentar={pedido.recargar} />;
  if (!pedido.data) return <EstadoErp tipo="error" titulo="Ese pedido no existe" mensaje="Volvé a Pedidos y elegilo de la lista." />;
  if (!estaAbierto(pedido.data)) {
    return <EstadoErp tipo="error" titulo={`El pedido ${pedido.data.numero} ya no está por llegar`}
      mensaje={`Está «${TEXTO_ESTADO_PEDIDO[pedido.data.estado].toLowerCase()}». Si llegó algo más, recibilo sin pedido.`} />;
  }
  return <Formulario key={pedido.data.id} companyId={companyId} puedeCrear={puedeCrear} pedido={pedido.data} />;
}

function Recibir() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!recibeCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no recibe mercadería" mensaje="Pedile al Dueño, al Gerente o al Bodeguero que la reciba." />;
  }
  return <ConPedido key={activa.id} companyId={activa.id} puedeCrear={editaProveedores(esDueno, activa.roles)} />;
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function RecibirPage() {
  return <Suspense><Recibir /></Suspense>;
}
