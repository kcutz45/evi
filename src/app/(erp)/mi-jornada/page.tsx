/**
 * page.tsx (/mi-jornada)
 * ---------------------------------------------------------------
 * PROPÓSITO: La jornada, los días y los pagos de quien tiene la sesión.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026): cada quien marca lo suyo.
 *
 * DEPENDE DE: components/erp/jornada/PantallaMiJornada.tsx
 * USADO EN:   ruta /mi-jornada (RUTA_MI_JORNADA)
 * ---------------------------------------------------------------
 */
'use client';

import { PantallaMiJornada } from '@/components/erp/jornada/PantallaMiJornada';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';

export default function MiJornadaPage() {
  const { activa } = useEmpresaActual();
  return activa ? <PantallaMiJornada companyId={activa.id} /> : null;
}
