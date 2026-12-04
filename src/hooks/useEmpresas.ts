/**
 * useEmpresas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Expone las empresas del usuario, la empresa activa y si
 *            es el Dueño: { empresas, activa, esDueno, isLoading, error }.
 *
 * POR QUÉ EXISTE: El marco del ERP (selector, navegación) y el panel
 *            necesitan lo mismo. Si la empresa guardada ya no está en la
 *            lista (le quitaron el acceso), se toma la primera.
 *
 * DEPENDE DE: services/erp/empresaService.ts, hooks/useAuth.ts,
 *             hooks/useAsyncData.ts, hooks/useEmpresaActiva.ts
 * USADO EN:   components/erp/*
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useMemo } from 'react';
import * as empresaService from '@/services/erp/empresaService';
import type { Empresa, NuevaEmpresa } from '@/types/erp';
import { useAsyncData } from './useAsyncData';
import { useAuth } from './useAuth';
import { useEmpresaActiva } from './useEmpresaActiva';

const SIN_EMPRESAS: Empresa[] = [];

export function useEmpresas() {
  const { usuario, perfil, isLoading: cargandoSesion } = useAuth();
  const { empresaId, elegir } = useEmpresaActiva();
  const userId = usuario?.id ?? '';

  const { data: empresas, isLoading, error, recargar } = useAsyncData(
    () => (userId ? empresaService.listarMisEmpresas(userId) : Promise.resolve(SIN_EMPRESAS)),
    SIN_EMPRESAS,
    userId,
  );

  const activa = useMemo(
    () => empresas.find((e) => e.id === empresaId) ?? empresas[0] ?? null,
    [empresas, empresaId],
  );

  const crear = useCallback(
    async (nueva: NuevaEmpresa) => {
      const id = await empresaService.crearEmpresa(nueva);
      elegir(id);
      recargar();
      return id;
    },
    [elegir, recargar],
  );

  return {
    empresas,
    activa,
    esDueno: perfil?.esDueno ?? false,
    isLoading: cargandoSesion || isLoading,
    error,
    elegir,
    crear,
  };
}
