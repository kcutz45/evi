/**
 * ProveedorEmpresa.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Comparte con todas las pantallas del ERP las empresas del
 *            usuario y la empresa activa.
 *
 * POR QUÉ EXISTE: El selector, la navegación y cada módulo necesitan
 *            la empresa activa. Sin este proveedor, cada uno llamaría a
 *            useEmpresas y la lista se pediría varias veces por pantalla.
 *
 * DEPENDE DE: hooks/useEmpresas.ts
 * USADO EN:   components/erp/MarcoErp.tsx (lo monta),
 *             módulos del ERP (useEmpresaActual)
 * ---------------------------------------------------------------
 */
'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useEmpresas } from '@/hooks/useEmpresas';

type ValorEmpresas = ReturnType<typeof useEmpresas>;

const Contexto = createContext<ValorEmpresas | null>(null);

export function ProveedorEmpresa({ children }: { children: ReactNode }) {
  const valor = useEmpresas();
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useEmpresaActual(): ValorEmpresas {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useEmpresaActual debe usarse dentro de <ProveedorEmpresa>.');
  return valor;
}
