/**
 * page.tsx (/caja)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Caja del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /caja
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_CAJA } from '@/lib/routes';

export default function CajaPage() {
  return <ModuloEnConstruccion ruta={RUTA_CAJA} />;
}
