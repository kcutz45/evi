/**
 * page.tsx (/pendientes)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Pendientes del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /pendientes
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_PENDIENTES } from '@/lib/routes';

export default function PendientesPage() {
  return <ModuloEnConstruccion ruta={RUTA_PENDIENTES} />;
}
