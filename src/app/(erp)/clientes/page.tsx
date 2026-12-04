/**
 * page.tsx (/clientes)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Clientes del ERP. Por ahora dice qué hará y en qué
 *            fase llega (docs/ERP_APP.md); se reemplaza en esa fase.
 * USADO EN:   ruta /clientes
 * ---------------------------------------------------------------
 */
import { ModuloEnConstruccion } from '@/components/erp/ModuloEnConstruccion';
import { RUTA_CLIENTES } from '@/lib/routes';

export default function ClientesPage() {
  return <ModuloEnConstruccion ruta={RUTA_CLIENTES} />;
}
