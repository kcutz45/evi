/**
 * useCompraPendiente.ts
 *
 * PROPÓSITO:  Guardar en este dispositivo la compra que se está armando y todavía no
 *             se confirma, una por empresa.
 * POR QUÉ EXISTE: Al salir de Comprar se perdía lo ingresado; el dueño pidió poder
 *             retomarla después (26-dic-2026). No toca el inventario ni la base.
 * DEPENDE DE: zustand, hooks/useLineasHeredadas.ts, lib/dates.ts
 * USADO EN:   compras/comprar/FlujoComprar.tsx, app/(erp)/compras/directa, app/(erp)/compras
 */
'use client';

import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { hoyGT } from '@/lib/dates';
import type { CompraArmada } from './useLineasHeredadas';

export interface CompraPendiente extends CompraArmada {
  modo: 'ahora' | 'ruta' | 'pedido';
  proveedor: string;
  total: number;
  fecha: string;
}

interface EstadoPendientes {
  porEmpresa: Record<string, CompraPendiente>;
  guardar: (companyId: string, compra: CompraPendiente) => void;
  quitar: (companyId: string) => void;
}

const usePendientes = create<EstadoPendientes>()(
  persist(
    (set) => ({
      porEmpresa: {},
      guardar: (companyId, compra) => set((s) => ({ porEmpresa: { ...s.porEmpresa, [companyId]: compra } })),
      quitar: (companyId) => set((s) => ({ porEmpresa: Object.fromEntries(Object.entries(s.porEmpresa).filter(([id]) => id !== companyId)) })),
    }),
    { name: 'evi-compra-pendiente', storage: createJSONStorage(() => localStorage) },
  ),
);

export function useCompraPendiente(companyId: string) {
  const compra = usePendientes((s) => s.porEmpresa[companyId]) ?? null;
  const quitar = usePendientes((s) => s.quitar);
  return { compra, descartar: () => quitar(companyId) };
}

interface CompraEnCurso extends CompraArmada { modo: CompraPendiente['modo']; proveedor: string; total: number }

// activo = false mientras hay otra compra pendiente sin decidir: así no se pisa.
export function useGuardarPendiente(companyId: string, activo: boolean, c: CompraEnCurso) {
  const guardar = usePendientes((s) => s.guardar);
  const quitar = usePendientes((s) => s.quitar);
  const tuvoLineas = useRef(false);
  const { proveedorId, lineas, modo, proveedor, total } = c;
  useEffect(() => {
    if (!activo) return;
    if (lineas.length > 0) {
      tuvoLineas.current = true;
      guardar(companyId, { proveedorId, lineas, modo, proveedor, total, fecha: hoyGT() });
    } else if (tuvoLineas.current) {
      tuvoLineas.current = false;
      quitar(companyId);
    }
  }, [activo, companyId, proveedorId, lineas, modo, proveedor, total, guardar, quitar]);
}
