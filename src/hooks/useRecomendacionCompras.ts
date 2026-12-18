/**
 * useRecomendacionCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los datos y las acciones de la Recomendación de compras:
 *            qué falta, qué tan urgente es, cuánto se sugiere y a qué
 *            proveedor se le compró la última vez.
 *
 * POR QUÉ EXISTE: Junta inventario, pedidos en ruta, ventas de 30 días
 *            y últimas compras; la pantalla solo pinta.
 *
 * DEPENDE DE: hooks/useInventario.ts, hooks/usePedidos.ts, hooks/useProveedores.ts,
 *             hooks/useCostoPapel.ts, services/erp/ventasRecientesService.ts,
 *             lib/queComprar.ts, lib/armarRecomendacion.ts
 * USADO EN:   app/(erp)/compras/que-comprar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useState } from 'react';
import { armarRecomendacion, DIAS_VENTAS } from '@/lib/armarRecomendacion';
import { sumarDias } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import { listaQueComprar } from '@/lib/queComprar';
import type { ProductoRecomendado } from '@/lib/recomendacionCompras';
import { rutaCompraConProductos, rutaPedidoConProductos } from '@/lib/routes';
import { cargarVendidoPorVariante } from '@/services/erp/ventasRecientesService';
import { useAsyncData } from './useAsyncData';
import { useUltimasCompras } from './useCostoPapel';
import { useInventario } from './useInventario';
import { usePedidos } from './usePedidos';
import { useProveedores } from './useProveedores';

const SIN_VENTAS = new Map<string, number>();

function useVendido(companyId: string) {
  const hoy = hoyGT();
  return useAsyncData(() => cargarVendidoPorVariante(companyId, sumarDias(hoy, -DIAS_VENTAS), hoy), SIN_VENTAS, `${companyId}:${hoy}`);
}

export function useRecomendacionCompras(companyId: string) {
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const pedidos = usePedidos(companyId, proveedores.data);
  const vendido = useVendido(companyId);
  const ultimas = useUltimasCompras(companyId, inventario.data.productos);
  const items = useMemo(() => {
    const { existencias, productos, ubicaciones } = inventario.data;
    return armarRecomendacion(listaQueComprar(existencias, pedidos.data, productos), { existencias, ubicaciones, vendido: vendido.data, ultimas });
  }, [inventario.data, pedidos.data, vendido.data, ultimas]);
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [excluidos, setExcluidos] = useState<Set<string>>(() => new Set());
  // Lo que va al pedido o a la compra: los productos de ese grupo que no se quitaron, con su cantidad.
  const elegidos = (grupo: readonly ProductoRecomendado[]) => grupo.filter((it) => !excluidos.has(it.productoId))
    .map((it) => ({ id: it.productoId, cantidad: cantidades[it.productoId] ?? it.cantidadSugerida }));
  return {
    items, cantidades, excluidos,
    isLoading: inventario.isLoading || pedidos.isLoading || vendido.isLoading,
    error: inventario.error ?? pedidos.error ?? vendido.error,
    recargar: () => { inventario.recargar(); pedidos.recargar(); vendido.recargar(); },
    cambiarCantidad: (id: string, valor: number) => setCantidades((c) => ({ ...c, [id]: valor })),
    quitar: (id: string) => setExcluidos((s) => new Set([...s, id])),
    hrefPedido: (grupo: readonly ProductoRecomendado[], proveedorId: string | null) => rutaPedidoConProductos(elegidos(grupo), proveedorId),
    hrefCompra: (grupo: readonly ProductoRecomendado[], proveedorId: string | null) => rutaCompraConProductos(elegidos(grupo), proveedorId),
  };
}

export type RecomendacionCompras = ReturnType<typeof useRecomendacionCompras>;
