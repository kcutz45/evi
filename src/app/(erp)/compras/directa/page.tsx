/**
 * page.tsx (/compras/directa)
 * ---------------------------------------------------------------
 * PROPÓSITO: Compra directa: lo que se compró sin pedido (en el mercado,
 *            al vendedor que pasó) entra al inventario con su costo y
 *            enseguida se anota el documento y si se pagó al contado o
 *            queda a crédito (Facturas de compra, ?recepcion=ID).
 *
 * POR QUÉ EXISTE: Pedido del cliente (17-dic-2026): una compra rápida con
 *            un botón «Producto nuevo» que guarde el costo de una vez. Usa
 *            el mismo asistente de Recibir; aquí solo cambia el final.
 *            Arriba se elige si «Va en ruta» (sigue como pedido) y acepta
 *            ?proveedor y ?productos de la Recomendación de compras.
 *
 * USADO EN:   ruta /compras/directa (RUTA_COMPRA_DIRECTA)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { HojaProductoRapido } from '@/components/erp/compras/directa/HojaProductoRapido';
import { PasoTipoCompra } from '@/components/erp/compras/nuevaCompra/PasoTipoCompra';
import { AsistenteRecepcion } from '@/components/erp/compras/recepcion/AsistenteRecepcion';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useInventario } from '@/hooks/useInventario';
import { useProductoRapido } from '@/hooks/useProductoRapido';
import { useProveedores } from '@/hooks/useProveedores';
import { useRecepcion } from '@/hooks/useRecepcion';
import { useRecepcionesRecientes } from '@/hooks/useRecepcionesRecientes';
import { useSugeridosAlLlegar, type Sugeridos } from '@/hooks/useSugeridosAlLlegar';
import { editaProveedores, facturaCompras, recibeCompras } from '@/lib/proveedores';
import { leerProductosPedidos } from '@/lib/queComprar';
import { RUTA_NUEVA_FACTURA, rutaPedidoConProductos, rutaPedidoNuevo } from '@/lib/routes';

// Desde la Recomendación de compras: ?proveedor=ID&productos=id:cantidad,… (se lee una vez por dirección).
function useDesdeRecomendacion() {
  const parametros = useSearchParams();
  const texto = parametros.get('productos');
  const sugeridos = useMemo(() => leerProductosPedidos(texto), [texto]);
  return { proveedor: parametros.get('proveedor') ?? '', sugeridos };
}

// «Va en ruta» se registra como pedido: se sigue en el asistente de pedidos con lo ya elegido.
const rutaEnRuta = (proveedorId: string, sugeridos: Sugeridos) =>
  (sugeridos.length > 0 ? rutaPedidoConProductos(sugeridos, proveedorId) : rutaPedidoNuevo(proveedorId || undefined));

function Formulario({ companyId, puedeCrear }: { companyId: string; puedeCrear: boolean }) {
  const router = useRouter();
  const desde = useDesdeRecomendacion();
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const forma = useRecepcion(companyId, inventario.data, proveedores.data, null, desde.proveedor);
  useSugeridosAlLlegar(forma.actual === 'productos', desde.sugeridos, inventario.data, forma);
  const recientes = useRecepcionesRecientes(companyId, proveedores.data);
  const rapido = useProductoRapido(companyId, inventario.data.productos, inventario.recargar, forma.agregar);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  // Guardada la mercadería, se sigue con el documento y el pago de esa misma compra.
  const seguir = () => {
    void forma.seguir().then((id) => { if (id) router.push(`${RUTA_NUEVA_FACTURA}?recepcion=${id}`); });
  };
  const tipo = <PasoTipoCompra tipo="en_sitio" onTipo={(t) => { if (t === 'en_ruta') router.push(rutaEnRuta(forma.proveedorId, desde.sugeridos)); }} />;
  return (
    <>
      <AsistenteRecepcion datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear}
        recientes={recientes} onSeguir={seguir} directa onProductoNuevo={rapido.abrir} antesDelProveedor={tipo} />
      {rapido.abierta && <HojaProductoRapido r={rapido} />}
      <AvisoErp texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

export default function CompraDirectaPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!recibeCompras(esDueno, activa.roles) || !facturaCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Tu rol no registra compras" mensaje="Pedile al Dueño o al Gerente que registre la compra." />;
  }
  // useSearchParams pide un límite de Suspense para poder prerenderizar la página.
  return (
    <Suspense fallback={<EstadoErp tipo="cargando" />}>
      <Formulario key={activa.id} companyId={activa.id} puedeCrear={editaProveedores(esDueno, activa.roles)} />
    </Suspense>
  );
}
