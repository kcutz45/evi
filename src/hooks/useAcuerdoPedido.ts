/**
 * useAcuerdoPedido.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Quién toma el pedido y cuándo se paga, con lo de siempre ya puesto.
 *
 * POR QUÉ EXISTE: Son datos del proveedor elegido: al cambiarlo se vuelven a proponer.
 *
 * DEPENDE DE: services/erp/visitadorService.ts, lib/pedidoArmado.ts
 * USADO EN:   components/erp/compras/comprar/FlujoPedido.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { pagoSugerido, pagoValido, visitadorDeHoy } from '@/lib/pedidoArmado';
import { listarVisitadores } from '@/services/erp/visitadorService';
import type { Proveedor } from '@/types/compras';
import type { Visitador } from '@/types/visitadores';
import { useAsyncData } from './useAsyncData';

// undefined = lo que propone la app; null = elegido «sin visitador» o «al recibir».
interface Elegido { proveedorId: string; visitadorId?: string | null; paga?: string | null }

const NINGUNO: Visitador[] = [];

export function useAcuerdoPedido(companyId: string, proveedor: Proveedor | undefined, llega: string, visitadorInicial: string | null) {
  const proveedorId = proveedor?.id ?? '';
  // Sin ellos el pedido se guarda igual: solo no se ofrece elegir.
  const { data: visitadores } = useAsyncData<Visitador[]>(
    () => (proveedorId ? listarVisitadores(companyId, proveedorId).catch(() => NINGUNO) : Promise.resolve(NINGUNO)), NINGUNO, `${companyId}|${proveedorId}`);
  const [guardado, setGuardado] = useState<Elegido | null>(null);
  const elegido = guardado?.proveedorId === proveedorId ? guardado : null;
  const existe = (id: string | null) => (visitadores.some((v) => v.id === id) ? id : null);
  const propuesto = existe(visitadorInicial) ?? visitadorDeHoy(visitadores, hoyGT());
  const visitadorId = elegido?.visitadorId === undefined ? propuesto : existe(elegido.visitadorId);
  const cambiar = (c: Partial<Elegido>) => setGuardado({ ...elegido, proveedorId, ...c });
  return {
    visitadores, visitadorId, visitador: visitadores.find((v) => v.id === visitadorId)?.nombre ?? null,
    paga: pagoValido(elegido?.paga === undefined ? pagoSugerido(proveedor, llega) : elegido.paga, llega),
    elegirVisitador: (id: string | null) => cambiar({ visitadorId: id }),
    elegirPaga: (fecha: string | null) => cambiar({ paga: fecha }),
    // Lo que ya tenía un pedido que se continúa.
    poner: (e: Required<Elegido>) => setGuardado(e),
  };
}

export type AcuerdoEnCurso = ReturnType<typeof useAcuerdoPedido>;
