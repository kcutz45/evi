/**
 * page.tsx (/compras/facturas/nueva)
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar la compra de una recepción (factura, recibo o
 *            nada) y, si es de contado, pagarla ahí mismo.
 *
 * POR QUÉ EXISTE: Une la empresa, el permiso compra.facturar (Dueño y
 *            Gerente), las recepciones, los proveedores y las cuentas de
 *            dinero con la pantalla, que solo pinta. Con ?recepcion=…
 *            llega desde Compras; sin él, primero se elige la entrega. Al
 *            guardar vuelve al Historial con el aviso.
 *
 * USADO EN:   ruta /compras/facturas/nueva (RUTA_NUEVA_FACTURA)
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AvisoErp } from '@/components/erp/AvisoErp';
import { ElegirRecepcion } from '@/components/erp/compras/compra/ElegirRecepcion';
import { RegistrarCompra } from '@/components/erp/compras/compra/RegistrarCompra';
import { EstadoErp } from '@/components/erp/EstadoErp';
import { useEmpresaActual } from '@/components/erp/ProveedorEmpresa';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useCompra } from '@/hooks/useCompra';
import { facturaCompras } from '@/lib/proveedores';
import { pagoDeEntrega } from '@/lib/pedidoArmado';
import { RUTA_FACTURAS } from '@/lib/routes';
import { listarProveedores, listarRecepciones } from '@/services/erp/compraService';
import { acuerdosDePedidos } from '@/services/erp/pedidoArmadoService';
import { listarCuentas } from '@/services/erp/pagoService';
import type { Proveedor, Recepcion } from '@/types/compras';
import type { CuentaDinero } from '@/types/facturas';
import type { AcuerdoGuardado } from '@/types/pedidoArmado';

interface Datos {
  recepciones: Recepcion[];
  proveedores: Proveedor[];
  cuentas: CuentaDinero[];
  acuerdos: AcuerdoGuardado[];
}

const VACIO: Datos = { recepciones: [], proveedores: [], cuentas: [], acuerdos: [] };

async function cargar(companyId: string): Promise<Datos> {
  const [proveedores, cuentas, acuerdos] = await Promise.all([listarProveedores(companyId), listarCuentas(companyId), acuerdosDePedidos(companyId)]);
  return { proveedores, cuentas, acuerdos, recepciones: await listarRecepciones(companyId, proveedores) };
}

function Formulario({ companyId, datos, recepcionId }: { companyId: string; datos: Datos; recepcionId: string }) {
  const router = useRouter();
  const forma = useCompra(companyId, { ...datos, recepcionId, acordado: pagoDeEntrega(datos.acuerdos, recepcionId) });
  const guardar = () => {
    void forma.guardar().then((r) => { if (r) router.push(`${RUTA_FACTURAS}?listo=${r}`); });
  };
  return (
    <>
      <RegistrarCompra forma={forma} cuentas={datos.cuentas} onGuardar={guardar} />
      <AvisoErp error texto={forma.error} onCerrar={forma.cerrarError} />
    </>
  );
}

// La pantalla arranca con los datos ya cargados: así viene todo lleno.
function Cargar({ companyId }: { companyId: string }) {
  const carga = useAsyncData<Datos>(() => cargar(companyId), VACIO, companyId);
  const recepcionId = useSearchParams().get('recepcion');
  if (carga.isLoading) return <EstadoErp tipo="cargando" />;
  if (carga.error) return <EstadoErp tipo="error" titulo="No fue posible cargar las compras" mensaje={carga.error} onReintentar={carga.recargar} />;
  // Sin recepción, o una que ya tiene su compra (p. ej. al volver atrás): elegir otra.
  const pendiente = carga.data.recepciones.some((r) => r.id === recepcionId && !r.facturada);
  if (!recepcionId || !pendiente) return <ElegirRecepcion recepciones={carga.data.recepciones} />;
  return <Formulario key={recepcionId} companyId={companyId} datos={carga.data} recepcionId={recepcionId} />;
}

function NuevaCompra() {
  const { activa, esDueno } = useEmpresaActual();
  if (!activa) return null;
  if (!facturaCompras(esDueno, activa.roles)) {
    return <EstadoErp tipo="sin-empresa" titulo="Su rol no registra compras" mensaje="Solicite al Dueño o al Gerente que la registre." />;
  }
  return <Cargar key={activa.id} companyId={activa.id} />;
}

// useSearchParams pide un límite de Suspense en Next 14.
export default function NuevaCompraPage() {
  return <Suspense><NuevaCompra /></Suspense>;
}
