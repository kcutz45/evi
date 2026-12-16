/**
 * page.tsx (/compras/por-pagar)
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista de proveedores a los que se les debe, con vencidos y
 *            botón Pagar.
 *
 * POR QUÉ EXISTE: Punto 22 de cuentas por pagar (Entrega B). Une
 *            useEmpresaActual + usePorPagar con PantallaPorPagar.
 *
 * DEPENDE DE: ProveedorEmpresa, hooks/usePorPagar.ts,
 *             components/erp/compras/porPagar/PantallaPorPagar.tsx
 * USADO EN:   App Router (/compras/por-pagar)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { PantallaPorPagar } from '@/components/erp/compras/porPagar/PantallaPorPagar';
import { usePorPagar } from '@/hooks/usePorPagar';
import { rutaCuentaProveedor } from '@/lib/routes';

function Contenido({ companyId }: { companyId: string }) {
  const router = useRouter();
  const c = usePorPagar(companyId);
  return (
    <PantallaPorPagar companyId={companyId} deudas={c.data} totales={c.totales}
      isLoading={c.isLoading} error={c.error} sinPermiso={c.sinPermiso}
      onAbrir={(id) => router.push(rutaCuentaProveedor(id))} onRecargar={c.recargar} />
  );
}

export default function PorPagarPage() {
  const { activa } = useEmpresaActual();
  if (!activa) return null;
  return <Contenido key={activa.id} companyId={activa.id} />;
}
