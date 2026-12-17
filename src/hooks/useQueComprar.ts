/**
 * useQueComprar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista de «Qué comprar» con lo que la persona marcó y
 *            cuánto quiere pedir de cada producto, y el enlace al pedido
 *            nuevo con todo eso ya anotado.
 *
 * POR QUÉ EXISTE: Junta existencias, mínimos y pedidos abiertos
 *            (lib/queComprar.ts); la pantalla solo pinta (EVI_SPEC §2.1).
 *
 * DEPENDE DE: hooks/useInventario.ts, hooks/usePedidos.ts, hooks/useProveedores.ts,
 *             lib/queComprar.ts, lib/routes.ts
 * USADO EN:   app/(erp)/compras/que-comprar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useState } from 'react';
import { listaQueComprar } from '@/lib/queComprar';
import { rutaPedidoConProductos } from '@/lib/routes';
import { useInventario } from './useInventario';
import { usePedidos } from './usePedidos';
import { useProveedores } from './useProveedores';

export function useQueComprar(companyId: string) {
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const pedidos = usePedidos(companyId, proveedores.data);
  const lista = useMemo(
    () => listaQueComprar(inventario.data.existencias, pedidos.data, inventario.data.productos),
    [inventario.data, pedidos.data],
  );
  // Cantidad escrita por la persona (texto); sin escribir, vale la sugerida. Marcado: va al pedido.
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [quitados, setQuitados] = useState<Set<string>>(new Set());
  const cantidadDe = (id: string, sugerido: number) => cantidades[id] ?? (sugerido > 0 ? String(sugerido) : '');
  const marcado = (id: string, sugerido: number) => !quitados.has(id) && Number(cantidadDe(id, sugerido)) > 0;
  const elegidos = lista
    .filter((x) => marcado(x.producto.id, x.sugerido))
    .map((x) => ({ id: x.producto.id, cantidad: Number(cantidadDe(x.producto.id, x.sugerido)) }));
  return {
    lista, elegidos, cantidadDe, marcado,
    isLoading: inventario.isLoading || pedidos.isLoading,
    error: inventario.error ?? pedidos.error,
    recargar: () => { inventario.recargar(); pedidos.recargar(); },
    escribir: (id: string, texto: string) => {
      setCantidades((c) => ({ ...c, [id]: texto.replace(/\D/g, '') }));
      setQuitados((q) => { const s = new Set(q); s.delete(id); return s; });
    },
    alternar: (id: string, sugerido: number) => setQuitados((q) => {
      const s = new Set(q);
      if (marcado(id, sugerido)) s.add(id); else s.delete(id);
      return s;
    }),
    hrefPedido: elegidos.length > 0 ? rutaPedidoConProductos(elegidos) : null,
  };
}
