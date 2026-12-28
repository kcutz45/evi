/**
 * useCombosVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los combos que se pueden vender ahora en /vender: cuáles
 *            hay, cuál está abierto para armarlo y agregarlo al ticket.
 *
 * POR QUÉ EXISTE: El cupo de regalos cambia con cada venta (y en otra
 *            caja), así que la lista se vuelve a pedir al terminar cada
 *            venta. La base revisa el cupo de nuevo al cobrar.
 *
 * DEPENDE DE: services/erp/comboService.ts, hooks/useAsyncData.ts, hooks/useTicketMadre.ts (tipo)
 * USADO EN:   hooks/useVender.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import type { TicketMadreHook } from '@/hooks/useTicketMadre';
import type { Combo, CombosVenta } from '@/lib/comboSchemas';
import type { PedidoCombo } from '@/lib/ticketCombo';
import { combosParaVender } from '@/services/erp/comboService';
import { useAsyncData } from './useAsyncData';

const NINGUNO: CombosVenta = { ubicaciones: [], combos: [], productos: [] };

// listaId: la del cliente elegido; las pagadas de un combo regalo van a precio de esa lista.
export function useCombosVenta(companyId: string, cajaId: string | null, ticket: TicketMadreHook, listaId: string | null) {
  const carga = useAsyncData<CombosVenta>(
    () => (cajaId ? combosParaVender(companyId, cajaId, listaId ?? undefined) : Promise.resolve(NINGUNO)), NINGUNO,
    `${companyId}:${cajaId ?? ''}:${listaId ?? ''}`);
  const [abierto, setAbierto] = useState<Combo | null>(null);

  // null si se agregó; si no, por qué (para mostrarlo en la ventana).
  const agregar = (pedidos: PedidoCombo[], veces: number): string | null => {
    if (!abierto) return null;
    const r = ticket.agregarCombo(abierto, carga.data.productos, pedidos, veces);
    if (r.error) return r.error;
    if (r.falta) return `${r.falta.variante}: pediste ${r.falta.lleva} unidades y hay ${r.falta.hay} en las bodegas que venden.`;
    setAbierto(null);
    return null;
  };

  // Al abrir, el ticket aprende el orden de bodegas de la caja (si todavía no lo sabía).
  const abrir = (c: Combo) => {
    // Recién cambiado el cliente, los combos todavía traen precios de la otra lista.
    if (carga.isLoading) return;
    if (ticket.ticket.ubicaciones.length === 0) ticket.ubicar(carga.data.ubicaciones);
    setAbierto(c);
  };

  return {
    lista: carga.data.combos, ubicaciones: carga.data.ubicaciones, productos: carga.data.productos, error: carga.error,
    abierto, abrir, cerrar: () => setAbierto(null), agregar, recargar: carga.recargar,
  };
}
