/**
 * enRutaDesdePedidos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte los pedidos abiertos en las tarjetas de «En ruta»
 *            (lib/comprasEnRuta.ts), con el nombre y la presentación de
 *            cada producto.
 *
 * POR QUÉ EXISTE: Hoy lo que está en tránsito son los pedidos a
 *            proveedores (también los que nacen de «Va en ruta» en Nueva
 *            compra). Un pedido se paga al recibirlo, con su factura:
 *            por eso queda «Pendiente de documento».
 *
 * DEPENDE DE: lib/pedidos.ts, lib/comprasEnRuta.ts
 * USADO EN:   app/(erp)/compras/en-camino/page.tsx
 * ---------------------------------------------------------------
 */
import type { CompraEnRuta, EstadoPagoEnRuta, ProductoEnRuta } from '@/lib/comprasEnRuta';
import { hoyGT } from '@/lib/dates';
import { estaAbierto, valorPedido } from '@/lib/pedidos';
import type { Producto } from '@/types/catalogo';
import type { LineaPedido, Pedido } from '@/types/pedidos';

// 0 = Registrada … 3 = Recibida (ETAPAS_RUTA). Un pedido abierto está en 1 o 2.
function etapaDe(p: Pedido): CompraEnRuta['etapa'] {
  if (p.estado === 'recibida' || p.estado === 'cerrada') return 3;
  if (p.estado === 'recibida_parcial') return 2;
  return p.estado === 'confirmada' ? 1 : 0;
}

function productoEnRuta(l: LineaPedido, porVariante: Map<string, Producto>): ProductoEnRuta {
  const producto = porVariante.get(l.variantId);
  const presentacion = producto?.presentaciones.find((x) => x.id === l.presentacionId);
  return {
    id: l.id, nombre: producto?.nombre ?? 'Producto archivado', presentacion: presentacion?.nombre ?? 'unidades',
    cantidadPedida: l.cantidad, cantidadRecibida: l.recibido, cantidadResuelta: l.resuelto, costoUnitario: l.costo, bonificacion: l.bonificacion,
  };
}

function pagoDe(p: Pedido): EstadoPagoEnRuta {
  const factura = p.seguimiento?.factura;
  if (!factura) return 'al_recibir';
  if (factura.pagado >= factura.total) return 'pagada';
  return factura.pagado > 0 ? 'parcial' : 'credito';
}

export function comprasEnRutaDe(pedidos: Pedido[], porVariante: Map<string, Producto>): CompraEnRuta[] {
  return pedidos.filter(estaAbierto).map((p) => ({
    id: p.id, numero: p.numero, origen: p.seguimiento?.factura ? 'compra_directa' : 'pedido', proveedor: p.proveedor || 'Proveedor', destinoNombre: null,
    fechaCompra: hoyGT(new Date(p.creado)), fechaEsperada: p.llega, total: p.seguimiento?.factura?.total ?? valorPedido(p), estadoPago: pagoDe(p),
    resuelveFaltantes: p.seguimiento?.resuelveFaltantes ?? false,
    compro: p.seguimiento?.compro ?? null, revisaron: p.seguimiento?.revisaron ?? null,
    etapa: etapaDe(p),
    productos: p.lineas.map((l) => productoEnRuta(l, porVariante)),
  }));
}
