/**
 * page.tsx (/compras/por-pagar/[id])
 * ---------------------------------------------------------------
 * PROPÓSITO: Estado de cuenta de un proveedor: facturas con saldo,
 *            pagos hechos, botón Pagar, impresión y anulación de pagos.
 *
 * POR QUÉ EXISTE: Punto 24 de cuentas por pagar (Entrega B). Toma como
 *            modelo app/(erp)/clientes/[id]/page.tsx y usa
 *            useCuentaProveedor.
 *
 * DEPENDE DE: ProveedorEmpresa, EstadoErp, EsqueletoLista, Button,
 *             hooks/useCuentaProveedor.ts, PantallaCuentaProveedor.tsx
 * USADO EN:   App Router (/compras/por-pagar/[id])
 * ---------------------------------------------------------------
 */
'use client';

import { useParams } from 'next/navigation';
import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { PantallaCuentaProveedor } from '@/components/erp/compras/porPagar/PantallaCuentaProveedor';
import { Button } from '@/components/ui/Button';
import { useCuentaProveedor } from '@/hooks/useCuentaProveedor';

function Cuenta({ companyId, empresaNombre, proveedorId, esDueno }: {
  companyId: string; empresaNombre: string; proveedorId: string; esDueno: boolean;
}) {
  const c = useCuentaProveedor(companyId, proveedorId);
  if (c.sinPermiso) {
    return <EstadoErp tipo="error" titulo="No tenés permiso para ver esto" mensaje={c.error ?? undefined} />;
  }
  if (c.isLoading && !c.data) return <EsqueletoLista />;
  if (c.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-10 text-center text-gold-ink">
        <p className="font-semibold">{c.error}</p>
        <Button variant="soft" onClick={c.recargar}>Reintentar</Button>
      </div>
    );
  }
  if (!c.data) {
    return <EstadoErp tipo="error" titulo="No encontramos ese proveedor" mensaje="Volvé a Por pagar y elegilo de nuevo." />;
  }
  return (
    <PantallaCuentaProveedor companyId={companyId} empresaNombre={empresaNombre} estado={c.data}
      debe={c.debe} esDueno={esDueno} anulando={c.anulando} onAnular={c.anular} onRecargar={c.recargar} />
  );
}

export default function CuentaProveedorPage() {
  const { id } = useParams<{ id: string }>();
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  const dueno = esDueno || activa.roles.includes('dueno');
  return <Cuenta key={`${activa.id}|${id}`} companyId={activa.id} empresaNombre={activa.nombre} proveedorId={id} esDueno={dueno} />;
}
