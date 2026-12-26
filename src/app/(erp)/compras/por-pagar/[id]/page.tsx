/**
 * page.tsx (/compras/por-pagar/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: Lleva a la cuenta dentro de la ficha del proveedor.
 *
 * POR QUÉ EXISTE: La cuenta se mudó a la ficha; los enlaces guardados siguen abriendo.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   ruta /compras/por-pagar/<id>
 * ---------------------------------------------------------------
 */
import { redirect } from 'next/navigation';
import { rutaCuentaProveedor } from '@/lib/routes';

export default function CuentaProveedorPage({ params }: { params: { id: string } }) {
  redirect(rutaCuentaProveedor(params.id));
}
