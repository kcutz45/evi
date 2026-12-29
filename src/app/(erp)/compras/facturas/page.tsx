/**
 * page.tsx (/compras/facturas)
 * ---------------------------------------------------------------
 * PROPÓSITO: Historial de compras de la empresa activa.
 *
 * POR QUÉ EXISTE: Une la empresa y hooks/useFacturas.ts con la pantalla. Si llega ?listo=pagada|credito, avisa cómo
 *            quedó la compra recién registrada.
 *
 * USADO EN:   ruta /compras/facturas (RUTA_FACTURAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { ListaFacturas } from '@/components/erp/compras/ListaFacturas';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useFacturas } from '@/hooks/useFacturas';
import { anulaCompras, facturaCompras } from '@/lib/proveedores';
import { RUTA_POR_PAGAR, rutaCuentaProveedor } from '@/lib/routes';

const AVISOS: Record<string, string> = {
  pagada: 'Compra registrada y pagada.',
  parcial: 'Compra registrada: se pagó una parte; el saldo está en Créditos activos.',
  credito: 'Compra registrada: el saldo está en Créditos activos.',
};

function Facturas() {
  const { activa, esDueno } = useEmpresaActual();
  const facturas = useFacturas(activa?.id ?? null);
  const router = useRouter();
  const puede = useAccesoErp();
  const listo = useSearchParams().get('listo');
  const [aviso, setAviso] = useState<string | null>(listo ? AVISOS[listo] ?? null : null);
  if (!activa) return null;
  return (
    <>
      <ListaFacturas facturas={facturas.data.facturas} anuladas={facturas.data.anuladas} sinRegistrar={facturas.data.sinRegistrar} isLoading={facturas.isLoading} error={facturas.error} onReintentar={facturas.recargar}
        puedeEditar={facturaCompras(esDueno, activa.roles)} enviando={facturas.enviando} onVerDeuda={puede(RUTA_POR_PAGAR) ? (f) => router.push(rutaCuentaProveedor(f.proveedorId)) : undefined} onAnotar={facturas.anotarNumero}
        puedeAnular={anulaCompras(esDueno, activa.roles)} anulando={facturas.anulando} errorAnular={facturas.errorAnular}
        onAnular={facturas.anular} onAnularEntrega={facturas.anularEntrega} onLimpiarAnular={facturas.limpiarErrorAnular} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
      <AvisoErp error texto={facturas.errorEnvio} onCerrar={facturas.cerrarError} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function FacturasPage() {
  return <Suspense><Facturas /></Suspense>;
}
