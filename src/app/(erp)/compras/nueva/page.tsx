/**
 * page.tsx (/compras/nueva)
 * ---------------------------------------------------------------
 * PROPÓSITO: Redirige /compras/nueva hacia la ruta real de registrar
 *            compra (/compras/facturas/nueva) definida en routes.ts.
 *
 * POR QUÉ EXISTE: Punto 19: evita un 404 si alguien escribe /compras/nueva
 *            manualmente en el navegador.
 *
 * DEPENDE DE: next/navigation, lib/routes.ts
 * USADO EN:   App Router (/compras/nueva)
 * ---------------------------------------------------------------
 */
import { redirect } from 'next/navigation';
import { RUTA_NUEVA_FACTURA } from '@/lib/routes';

export default function ComprasNuevaRedirect() {
  redirect(RUTA_NUEVA_FACTURA);
}
