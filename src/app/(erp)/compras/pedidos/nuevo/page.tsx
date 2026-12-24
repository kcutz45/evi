/**
 * page.tsx (/compras/pedidos/nuevo)
 * ---------------------------------------------------------------
 * PROPÓSITO: Armar y guardar un pedido al proveedor, paso a paso, en la
 *            empresa activa. ?proveedor=ID llega ya elegido (desde el
 *            calendario) y empieza en «¿Cuándo llega?».
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso compra.pedir (Dueño, Gerente
 *            y Bodeguero), los productos, los proveedores y
 *            hooks/usePedidoNuevo.ts con la pantalla, que solo pinta. Al
 *            guardar vuelve a Pedidos con el aviso (docs/ERP_PEDIDOS.md, D).
 *
 * USADO EN:   ruta /compras/pedidos/nuevo (RUTA_PEDIDO_NUEVO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { AsistentePedido } from '@/components/erp/compras/pedidos/AsistentePedido';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { usePedidoNuevo } from '@/hooks/usePedidoNuevo';
import { usePedidos } from '@/hooks/usePedidos';
import { useProveedores } from '@/hooks/useProveedores';
import { useSugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { editaProveedores, pideCompras } from '@/lib/proveedores';
import { leerProductosPedidos } from '@/lib/queComprar';
import { RUTA_PEDIDOS } from '@/lib/routes';

function Formulario({ companyId, puedeCrear }: { companyId: string; puedeCrear: boolean }) {
  const router = useRouter();
  const parametros = useSearchParams();
  const inicial = parametros.get('proveedor') ?? '';
  // Desde «Qué comprar»: ?productos=id:cantidad,… (se calcula una vez por dirección).
  const textoProductos = parametros.get('productos');
  const sugeridos = useMemo(() => leerProductosPedidos(textoProductos), [textoProductos]);
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const forma = usePedidoNuevo(companyId, inventario.data, proveedores.data, inicial, sugeridos);
  const sugerencias = useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, proveedores.data, forma);
  // Para avisar si ya hay un pedido abierto con el proveedor elegido.
  const { abiertos } = usePedidos(companyId, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  if (proveedores.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los proveedores" mensaje={proveedores.error} onReintentar={proveedores.recargar} />;

  const seguir = () => {
    void forma.seguir().then((id) => { if (id) router.push(`${RUTA_PEDIDOS}?listo=pedido&mandar=${id}`); });
  };
  return (
    <>
      <AsistentePedido datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear} abiertos={abiertos} onSeguir={seguir} sugerencias={sugerencias} />
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

function PedidoNuevo() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!pideCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no hace pedidos" mensaje="Pedile al Dueño, al Gerente o al Bodeguero que lo haga." />;
  }
  return <Formulario key={activa.id} companyId={activa.id} puedeCrear={editaProveedores(esDueno, activa.roles)} />;
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function PedidoNuevoPage() {
  return <Suspense><PedidoNuevo /></Suspense>;
}
