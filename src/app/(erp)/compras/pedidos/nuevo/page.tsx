/**
 * page.tsx (/compras/pedidos/nuevo)
 * ---------------------------------------------------------------
 * PROPÓSITO: Armar y guardar un pedido al proveedor en 2 pasos (Armar →
 *            Confirmar). Mantiene la ruta funcionando para enlaces
 *            guardados y accesos directos desde el calendario.
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 99): usa PASOS_PEDIDO_CORTO y las
 *            mismas piezas de Comprar para no mantener dos flujos.
 *
 * DEPENDE DE: hooks/usePedidoNuevo.ts, hooks/useSugerenciasProveedor.ts,
 *             components/erp/compras/comprar/*
 * USADO EN:   ruta /compras/pedidos/nuevo (RUTA_PEDIDO_NUEVO)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { MarcoComprar } from '@/components/erp/compras/comprar/MarcoComprar';
import { PasoArmarCompra } from '@/components/erp/compras/comprar/PasoArmarCompra';
import { PasoConfirmarCompra } from '@/components/erp/compras/comprar/PasoConfirmarCompra';
import { ModoLineasContext } from '@/components/erp/compras/recepcion/modoLineas';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { PASOS_PEDIDO_CORTO, usePedidoNuevo } from '@/hooks/usePedidoNuevo';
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
  const textoProductos = parametros.get('productos');
  const sugeridos = useMemo(() => leerProductosPedidos(textoProductos), [textoProductos]);
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const forma = usePedidoNuevo(companyId, inventario.data, proveedores.data, inicial, sugeridos, PASOS_PEDIDO_CORTO);
  const sugerencias = useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, proveedores.data, forma);
  const { abiertos } = usePedidos(companyId, proveedores.data);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;
  if (proveedores.error) return <EstadoErp tipo="error" titulo="No fue posible cargar los proveedores" mensaje={proveedores.error} onReintentar={proveedores.recargar} />;

  const seguir = () => {
    void forma.seguir().then((id) => { if (id) router.push(`${RUTA_PEDIDOS}?listo=pedido&mandar=${id}`); });
  };
  return (
    <ModoLineasContext.Provider value="pedir">
      <MarcoComprar titulo="Pedir" subtitulo="Va en camino" paso={forma.final ? 1 : 0} cancelarHref={RUTA_PEDIDOS}
        sucio={forma.lineas.length > 0 || forma.notas.trim() !== ''}>
        {!forma.final ? (
          <PasoArmarCompra datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear}
            abiertos={abiertos} sugerencias={sugerencias} onSeguir={seguir} />
        ) : (
          <PasoConfirmarCompra datos={inventario.data} forma={forma} proveedor={forma.proveedor}
            pedido={{ llega: forma.llega, notas: forma.notas, onFecha: forma.elegirFecha, onNotas: forma.escribirNotas }}
            sugerencias={sugerencias} textoGuardar="Guardar pedido" enviando={forma.enviando} onGuardar={seguir} onAtras={forma.atras} />
        )}
      </MarcoComprar>
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </ModoLineasContext.Provider>
  );
}

function PedidoNuevo() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!pideCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no hace pedidos" mensaje="Solicite al Dueño, al Gerente o al Bodeguero que lo haga." />;
  }
  return <Formulario key={activa.id} companyId={activa.id} puedeCrear={editaProveedores(esDueno, activa.roles)} />;
}

export default function PedidoNuevoPage() {
  return <Suspense><PedidoNuevo /></Suspense>;
}
