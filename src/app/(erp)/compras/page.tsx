/**
 * page.tsx (/compras)
 * ---------------------------------------------------------------
 * PROPÓSITO: Resumen de compras: cifras, gráficas y últimas entregas.
 *
 * POR QUÉ EXISTE: El dueño pidió un tablero solo de compras (26-dic-2026);
 *            los pedidos tienen su propia entrada en el menú.
 *
 * DEPENDE DE: hooks/useCompras.ts, hooks/usePorPagar.ts, hooks/usePedidos.ts,
 *             components/erp/compras/inicio/TableroCompras.tsx
 * USADO EN:   ruta /compras (RUTA_COMPRAS)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { AvisoCompraPendiente } from '@/components/erp/compras/comprar/AvisoCompraPendiente';
import { TableroCompras } from '@/components/erp/compras/inicio/TableroCompras';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useCompraPendiente } from '@/hooks/useCompraPendiente';
import { useCompras } from '@/hooks/useCompras';
import { useNombresEquipo } from '@/hooks/useNombresEquipo';
import { usePedidos } from '@/hooks/usePedidos';
import { usePorPagar } from '@/hooks/usePorPagar';
import { resumenEnRuta } from '@/lib/comprasEnRuta';
import { comprasEnRutaDe } from '@/lib/enRutaDesdePedidos';
import { facturaCompras, pideCompras } from '@/lib/proveedores';
import { RUTA_COMPRA_DIRECTA } from '@/lib/routes';

function Compras({ companyId, roles, esDueno }: { companyId: string; roles: string[]; esDueno: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const compras = useCompras(companyId);
  const pedidos = usePedidos(companyId, compras.data.proveedores);
  const deudas = usePorPagar(companyId);
  const nombres = useNombresEquipo(companyId, esDueno);
  const pendiente = useCompraPendiente(companyId);
  const [aviso, setAviso] = useState<string | null>(params.get('listo') === 'recepcion' ? 'Recepción guardada: ya está en el inventario' : null);
  const puedeComprar = pideCompras(esDueno, roles);
  return (
    <div className="flex flex-col gap-4">
      {puedeComprar && pendiente.compra && (
        <AvisoCompraPendiente compra={pendiente.compra} onDescartar={pendiente.descartar} onContinuar={() => router.push(`${RUTA_COMPRA_DIRECTA}?continuar=1`)} />
      )}
      <TableroCompras recepciones={compras.data.recepciones} isLoading={compras.isLoading} error={compras.error} onReintentar={compras.recargar}
        porPagar={deudas.error || deudas.isLoading ? null : deudas.totales} enRuta={resumenEnRuta(comprasEnRutaDe(pedidos.data, pedidos.porVariante), pedidos.hoy)}
        nombres={nombres} puedeComprar={puedeComprar} puedeFacturar={facturaCompras(esDueno, roles)} />
      <AvisoErp texto={aviso} onCerrar={() => setAviso(null)} />
    </div>
  );
}

export default function ComprasPage() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  return <Suspense><Compras key={activa.id} companyId={activa.id} roles={activa.roles} esDueno={esDueno} /></Suspense>;
}
