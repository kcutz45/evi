/**
 * usePuedeRecaudarDespues.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: ¿Se le ofrece «Cobrar después» a quien está vendiendo?
 *
 * POR QUÉ EXISTE: El Dueño y el Gerente siempre pueden; a los demás se les da el
 *            permiso en Miembros. Solo decide qué se muestra: la base valida igual.
 *
 * DEPENDE DE: services/erp/pedidoClienteService.ts
 * USADO EN:   app/(erp)/vender/page.tsx, app/(erp)/ventas/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useAsyncData } from '@/hooks/useAsyncData';
import { PEDIDOS_ACTIVOS } from '@/lib/pedidosCliente';
import { tienePermisoExtra } from '@/services/erp/pedidoClienteService';

// venta.por_recaudar (58_pedidos_por_recaudar.sql): entregar y cobrar después.
const DEJAN_POR_RECAUDAR = ['gerente'];

export function usePuedeRecaudarDespues(companyId: string, esDueno: boolean, roles: string[]): boolean {
  const porRol = esDueno || roles.some((r) => DEJAN_POR_RECAUDAR.includes(r));
  const extra = useAsyncData(() => (porRol || !PEDIDOS_ACTIVOS ? Promise.resolve(porRol) : tienePermisoExtra(companyId, 'venta.por_recaudar')), false, `${companyId}|${porRol}`);
  return PEDIDOS_ACTIVOS && (porRol || extra.data);
}
