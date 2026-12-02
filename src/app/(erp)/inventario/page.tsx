/**
 * page.tsx (/inventario)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Inventario del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /inventario
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_INVENTARIO } from '@/lib/routes';

export default function InventarioPage() {
  return <ModuloEnConstruccion ruta={RUTA_INVENTARIO} />;
}
