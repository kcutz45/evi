/**
 * page.tsx (/guia/practica)
 * ---------------------------------------------------------------
 * PROPÓSITO: Práctica guiada con datos temporales de la empresa activa.
 *
 * POR QUÉ EXISTE: Es lo primero que ve una empresa nueva. No guarda nada.
 *
 * USADO EN:   ruta /guia/practica (RUTA_PRACTICA)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaPractica } from '@/components/erp/guia/practica/PantallaPractica';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useGuiaVista } from '@/hooks/useGuiaPrimero';
import { ejemploPractica } from '@/lib/practica';

export default function PracticaPage() {
  const { activa } = useEmpresaActual();
  useGuiaVista(activa?.id ?? null);
  if (!activa) return null;
  return <PantallaPractica ejemplo={ejemploPractica(activa.rubro ?? 'otro')} />;
}
