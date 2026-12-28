/**
 * useVentanaProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La ventana «¿cuántas?» del producto madre: cuál está abierto,
 *            desde qué sabor y presentación (lo que dijo el código leído)
 *            y agregar sus renglones («Barbacoa 3 docenas, Limón 3»).
 *
 * POR QUÉ EXISTE: Leer un código y buscar por nombre terminan en el mismo
 *            lugar, como al anotar en papel: qué y cuántas. El error vuelve
 *            a la ventana, que lo muestra sin cerrarse.
 *
 * DEPENDE DE: hooks/useTicketMadre.ts
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { TicketMadreHook } from '@/hooks/useTicketMadre';
import type { UnidadesSueltasHook } from '@/hooks/useUnidadesSueltas';
import type { ProductoMadre, Ubicacion } from '@/lib/madreSchemas';
import type { Pedido } from '@/lib/ticketMadre';

export interface VentanaAbierta {
  producto: ProductoMadre;
  varianteId: string | null;        // el sabor del código leído (va primero y con el foco)
  presentacionId: string | null;    // la presentación elegida o del código leído
  codigo: string | null;
  cantidadInicial?: number;         // si escribió «5 coca», prellena esa cantidad
}

export function useVentanaProducto(ticket: TicketMadreHook, sueltas: UnidadesSueltasHook) {
  const [abierta, setAbierta] = useState<VentanaAbierta | null>(null);

  const abrir = (v: VentanaAbierta, ubicaciones: Ubicacion[]) => {
    ticket.recordar(v.producto, ubicaciones);
    setAbierta(v);
  };

  const agregar = (pedidos: Pedido[]): string | null => {
    if (!abierta) return null;
    const falta = sueltas.agregar(abierta.producto, pedidos, abierta.codigo);
    if (falta) return `${falta.variante}: pidió ${falta.lleva} unidades y hay ${falta.hay} en las bodegas que venden.`;
    setAbierta(null);
    return null;
  };

  return { abierta, abrir, agregar, cerrar: () => setAbierta(null) };
}
