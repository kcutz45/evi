/**
 * page.tsx (/reportes-erp)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo ReportesErp del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /reportes-erp
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_REPORTES_ERP } from '@/lib/routes';

export default function ReportesErpPage() {
  return <ModuloEnConstruccion ruta={RUTA_REPORTES_ERP} />;
}
