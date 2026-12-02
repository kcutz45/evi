/**
 * page.tsx (/vender)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Vender del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /vender
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_VENDER } from '@/lib/routes';

export default function VenderPage() {
  return <ModuloEnConstruccion ruta={RUTA_VENDER} />;
}
