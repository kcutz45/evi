/**
 * page.tsx (/compras)
 * ---------------------------------------------------------------
 * PROPÓSITO: Módulo Compras de la empresa activa: recepciones de
 *            mercadería y accesos a recibir y a proveedores.
 *
 * POR QUÉ EXISTE: Une la empresa y hooks/useCompras.ts con la pantalla,
 *            que solo pinta. Si llega ?listo=recepcion, avisa que se
 *            guardó. Fase 3.
 *
 * USADO EN:   ruta /compras (RUTA_COMPRAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { ListaCompras } from '@/components/erp/compras/ListaCompras';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCompras } from '@/hooks/useCompras';
import { facturaCompras, recibeCompras } from '@/lib/proveedores';

function Compras() {
  const { activa, esDueno } = useEmpresaActual();
  const compras = useCompras(activa?.id ?? null);
  const listo = useSearchParams().get('listo');
  const [aviso, setAviso] = useState<string | null>(listo === 'recepcion' ? 'Recepción guardada: ya está en el inventario' : null);
  if (!activa) return null;
  return (
    <>
      <ListaCompras recepciones={compras.data.recepciones} proveedores={compras.data.proveedores.filter((p) => !p.archivado).length} isLoading={compras.isLoading} error={compras.error}
        puedeRecibir={recibeCompras(esDueno, activa.roles)} puedeFacturar={facturaCompras(esDueno, activa.roles)} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </>
  );
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function ComprasPage() {
  return <Suspense><Compras /></Suspense>;
}
