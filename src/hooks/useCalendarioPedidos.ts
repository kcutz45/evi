/**
 * useCalendarioPedidos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El calendario de pedidos de la empresa activa: lo de hoy,
 *            la semana que se está viendo (con ‹ ›) y los proveedores
 *            que todavía no tienen día fijo. También guardar un proveedor
 *            desde aquí (para ponerle sus días).
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso A. Une los proveedores
 *            (hooks/useProveedores.ts) con las reglas puras de
 *            lib/calendarioPedidos.ts; la pantalla solo pinta.
 *
 * DEPENDE DE: hooks/useProveedores.ts, lib/calendarioPedidos.ts, lib/dates.ts
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { eventosDelDia, lunesDe, semanaDePedidos, sumarDias } from '@/lib/calendarioPedidos';
import { DIAS_POR_SEMANA } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { useProveedores } from './useProveedores';

export function useCalendarioPedidos(companyId: string | null) {
  const proveedores = useProveedores(companyId);
  const hoy = hoyGT();
  const [lunes, setLunes] = useState(() => lunesDe(hoy));
  const activos = proveedores.data.filter((p) => !p.archivado);
  return {
    isLoading: proveedores.isLoading,
    error: proveedores.error,
    enviando: proveedores.enviando,
    guardar: proveedores.guardar,
    hoy,
    lunes,
    esEstaSemana: lunes === lunesDe(hoy),
    proveedores: activos,
    deHoy: eventosDelDia(activos, hoy),
    semana: semanaDePedidos(activos, lunes),
    sinDias: activos.filter((p) => p.pedido.dias.length === 0),
    anterior: () => setLunes((l) => sumarDias(l, -DIAS_POR_SEMANA)),
    siguiente: () => setLunes((l) => sumarDias(l, DIAS_POR_SEMANA)),
    estaSemana: () => setLunes(lunesDe(hoy)),
  };
}
