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
import type { Empresa, NuevaEmpresa, Rubro } from '@/types/erp';
import { useAsyncData } from './useAsyncData';
import { useAuth } from './useAuth';
import { useEmpresaActiva } from './useEmpresaActiva';

const SIN_EMPRESAS: Empresa[] = [];

// Las dos formas de abrir una empresa; al terminar queda elegida.
function useAltaEmpresa(elegir: (id: string) => void, recargar: () => void) {
  const crear = useCallback(async (nueva: NuevaEmpresa) => {
    const id = await empresaService.crearEmpresa(nueva);
    elegir(id);
    recargar();
    return id;
  }, [elegir, recargar]);
  // Registro propio (48_registro.sql): la persona queda como Dueño de su empresa.
  const registrar = useCallback(async (nombre: string, rubro: Rubro) => {
    elegir(await empresaService.registrarEmpresa(nombre, rubro));
    recargar();
  }, [elegir, recargar]);
  return { crear, registrar };
}

export function useEmpresas() {
  const { usuario, perfil, isLoading: cargandoSesion } = useAuth();
  const userId = usuario?.id ?? '';
  const { empresaId, elegir } = useEmpresaActiva(userId);

  const { data: empresas, isLoading, error, recargar } = useAsyncData(
    () => (userId ? empresaService.listarMisEmpresas(userId) : Promise.resolve(SIN_EMPRESAS)),
    SIN_EMPRESAS,
    userId,
    userId ? `empresas|${userId}` : undefined,
  );

  const activa = useMemo(
    () => empresas.find((e) => e.id === empresaId) ?? empresas[0] ?? null,
    [empresas, empresaId],
  );

  const { crear, registrar } = useAltaEmpresa(elegir, recargar);
  // El dueño general crea empresas, pero manda solo donde figura como Dueño (66_cada_quien_su_negocio.sql).
  const esDuenoGeneral = perfil?.esDueno ?? false;
  return {
    empresas,
    activa,
    esDuenoGeneral,
    esDueno: Boolean(activa?.roles.includes('dueno')),
    // Al recargar los datos de la que ya está elegida, la pantalla no se quita.
    isLoading: cargandoSesion || (isLoading && !empresas.some((e) => e.id === (empresaId ?? empresas[0]?.id))),
    error,
    elegir,
    recargar,
    crear,
    registrar,
  };
}
