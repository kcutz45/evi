/**
 * page.tsx (/productos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Productos del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /productos
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_PRODUCTOS } from '@/lib/routes';

export default function ProductosPage() {
  return <ModuloEnConstruccion ruta={RUTA_PRODUCTOS} />;
}
