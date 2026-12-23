/**
 * page.tsx (/compras/facturas)
 * ---------------------------------------------------------------
 * PROPÓSITO: Compras registradas de la empresa activa: lo que se debe,
 *            pagar (completo o abono), anotar números pendientes y anular.
 *
 * POR QUÉ EXISTE: Une la empresa y hooks/useFacturas.ts con la pantalla,
 *            que solo pinta. Si llega ?listo=pagada|credito, avisa cómo
 *            quedó la compra recién registrada.
 *
 * USADO EN:   ruta /compras/facturas (RUTA_FACTURAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { ListaFacturas } from '@/components/erp/compras/ListaFacturas';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useFacturas } from '@/hooks/useFacturas';
import { anulaCompras, facturaCompras } from '@/lib/proveedores';

const AVISOS: Record<string, string> = {
  pagada: 'Compra registrada y pagada.',
  parcial: 'Compra registrada: se pagó una parte y el resto queda por pagar.',
  credito: 'Compra registrada: queda por pagar.',
};

function Facturas() {
  const { activa, esDueno } = useEmpresaActual();
  const facturas = useFacturas(activa?.id ?? null);
  const listo = useSearchParams().get('listo');
  const [aviso, setAviso] = useState<string | null>(listo ? AVISOS[listo] ?? null : null);
  if (!activa) return null;
  return (
    <>
      <ListaFacturas facturas={facturas.data.facturas} anuladas={facturas.data.anuladas} sinRegistrar={facturas.data.sinRegistrar} cuentas={facturas.data.cuentas} isLoading={facturas.isLoading} error={facturas.error} onReintentar={facturas.recargar}
        puedeEditar={facturaCompras(esDueno, activa.roles)} enviando={facturas.enviando} onPagar={facturas.pagar} onAnotar={facturas.anotarNumero}
        puedeAnular={anulaCompras(esDueno, activa.roles)} anulando={facturas.anulando} errorAnular={facturas.errorAnular}
        onAnular={facturas.anular} onAnularEntrega={facturas.anularEntrega} onLimpiarAnular={facturas.limpiarErrorAnular} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
      <AvisoErp texto={facturas.errorEnvio} onCerrar={facturas.cerrarError} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function FacturasPage() {
  return <Suspense><Facturas /></Suspense>;
}
