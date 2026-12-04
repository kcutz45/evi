/**
 * layout.tsx (ERP)
 * ---------------------------------------------------------------
 * PROPÓSITO: Todas las pantallas del ERP comparten el marco: barra
 *            lateral, empresa activa y navegación.
 *
 * POR QUÉ EXISTE: El grupo (erp) no aparece en la URL; agrupa los
 *            módulos para que el marco se monte una sola vez y no se
 *            vuelva a pedir la lista de empresas al cambiar de módulo.
 *
 * USADO EN:   app/(erp)/*
 * ---------------------------------------------------------------
 */
import type { ReactNode } from 'react';
import { MarcoErp } from '@/components/erp/MarcoErp';

export default function ErpLayout({ children }: { children: ReactNode }) {
  return <MarcoErp>{children}</MarcoErp>;
}
