/**
 * page.tsx (/compras/directa)
 * ---------------------------------------------------------------
 * PROPÓSITO: Compra directa: lo que se compró sin pedido (en el mercado,
 *            al vendedor que pasó). En un solo asistente: proveedor,
 *            dónde se guarda, productos con su costo, comprobante y pago
 *            (todo, una parte o a crédito). Se guarda todo junto.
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
import { PasoDocumentoPago } from '@/components/erp/compras/compraInstante/PasoDocumentoPago';
import { ResumenCompraDirecta } from '@/components/erp/compras/compraInstante/ResumenCompraDirecta';
import { PasoTipoCompra } from '@/components/erp/compras/nuevaCompra/PasoTipoCompra';
import { AsistenteRecepcion } from '@/components/erp/compras/recepcion/AsistenteRecepcion';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCompraDirecta } from '@/hooks/useCompraDirecta';
import { useInventario } from '@/hooks/useInventario';
import { useProductoRapido } from '@/hooks/useProductoRapido';
import { useProveedores } from '@/hooks/useProveedores';
import { PASOS_COMPRA_DIRECTA, useRecepcion } from '@/hooks/useRecepcion';
import { useRecepcionesRecientes } from '@/hooks/useRecepcionesRecientes';
import { useSugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { useSugeridosAlLlegar, type Sugeridos } from '@/hooks/useSugeridosAlLlegar';
import { editaProveedores, facturaCompras, recibeCompras } from '@/lib/proveedores';
import { leerProductosPedidos } from '@/lib/queComprar';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_FACTURAS, rutaPedidoConProductos, rutaPedidoNuevo } from '@/lib/routes';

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
  const forma = useRecepcion(companyId, inventario.data, proveedores.data, null, desde.proveedor, PASOS_COMPRA_DIRECTA);
  const sugerencias = useSugerenciasProveedor(companyId, forma.proveedorId, inventario.data, proveedores.data, forma);
  const compra = useCompraDirecta(companyId, proveedores.data.find((p) => p.id === forma.proveedorId), forma.total);
  useSugeridosAlLlegar(forma.actual === 'productos', desde.sugeridos, inventario.data, forma);
  const recientes = useRecepcionesRecientes(companyId, proveedores.data);
  const rapido = useProductoRapido(companyId, inventario.data.productos, inventario.recargar, forma.agregar);
  if (inventario.isLoading && inventario.data.productos.length === 0) return <EstadoErp tipo="cargando" />;
  if (inventario.error) return <EstadoErp tipo="error" titulo="No pudimos cargar los productos" mensaje={inventario.error} onReintentar={inventario.recargar} />;

  // En «Documento y pago» no se sigue con algo pendiente; al final se guarda mercadería, compra y pago.
  const seguir = () => {
    if (forma.actual === 'pago' && compra.falta) { compra.marcarFaltas(); return; }
    if (forma.actual !== 'revisar') { void forma.seguir(); return; }
    void compra.guardar(forma.seguir).then((r) => { if (r) router.push(`${RUTA_FACTURAS}?listo=${r}`); });
  };
  const ubicacion = inventario.data.ubicaciones.find((u) => u.id === forma.ubicacionId)?.nombre ?? '';
  const hoy = pagoDeHoy(compra.doc, compra.montos.total);
  const textoGuardar = hoy > 0 ? `Guardar y pagar ${formatCurrency(hoy)}` : 'Guardar compra';
  const tipo = <PasoTipoCompra tipo="en_sitio" onTipo={(t) => { if (t === 'en_ruta') router.push(rutaEnRuta(forma.proveedorId, desde.sugeridos)); }} />;
  return (
    <>
      <AsistenteRecepcion datos={inventario.data} forma={forma} proveedores={proveedores} puedeCrearProveedor={puedeCrear}
        recientes={recientes} onSeguir={seguir} directa onProductoNuevo={rapido.abrir} antesDelProveedor={tipo}
        pasoPago={<PasoDocumentoPago c={compra} />} resumenPago={<ResumenCompraDirecta c={compra} ubicacion={ubicacion} />}
        textoGuardar={compra.yaGuardada ? 'Terminar de guardar' : textoGuardar} enviando={compra.enviando} sugerencias={sugerencias} />
      {rapido.abierta && <HojaProductoRapido r={rapido} />}
      <AvisoErp texto={forma.error ?? compra.error} onCerrar={forma.error ? forma.cerrarError : compra.cerrarError} />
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
