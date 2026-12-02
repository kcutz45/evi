/**
 * page.tsx (/compras)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Compras del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /compras
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_COMPRAS } from '@/lib/routes';

export default function ComprasPage() {
  return <ModuloEnConstruccion ruta={RUTA_COMPRAS} />;
}
