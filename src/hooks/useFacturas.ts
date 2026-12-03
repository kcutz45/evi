/**
 * useFacturas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las compras registradas (la más nueva arriba) con su
 *            proveedor, total, vencimiento y cuánto se ha pagado; más las
 *            acciones de pagar (completo o abono) y anotar el número que
 *            quedó pendiente.
 *
 * POR QUÉ EXISTE: Lo que se le debe a cada proveedor y para cuándo. Al
 *            crédito se paga después desde aquí; el número largo de la
 *            factura se anota con calma. También trae las entregas sin
 *            registrar, para avisar qué papeles faltan.
 *
 * DEPENDE DE: services/erp/facturaService.ts, services/erp/pagoService.ts,
 *             services/erp/compraService.ts, lib/pagos.ts,
 *             lib/facturas.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   app/(erp)/compras/facturas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { sinFactura } from '@/lib/facturas';
import { aPayloadPago } from '@/lib/pagos';
import { listarProveedores, listarRecepciones } from '@/services/erp/compraService';
import { completarDocumento, listarFacturas } from '@/services/erp/facturaService';
import { listarCuentas, registrarPago } from '@/services/erp/pagoService';
import type { Recepcion } from '@/types/compras';
import type { CuentaDinero, DatosPago, Factura } from '@/types/facturas';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

interface DatosFacturas {
  facturas: Factura[];
  cuentas: CuentaDinero[];
  // Entregas que entraron a bodega y todavía no tienen su compra: papel pendiente.
  sinRegistrar: Recepcion[];
}

const VACIO: DatosFacturas = { facturas: [], cuentas: [], sinRegistrar: [] };

async function cargar(companyId: string): Promise<DatosFacturas> {
  const [proveedores, cuentas] = await Promise.all([listarProveedores(companyId), listarCuentas(companyId)]);
  const [facturas, recepciones] = await Promise.all([listarFacturas(companyId, proveedores), listarRecepciones(companyId, proveedores)]);
  return { facturas, cuentas, sinRegistrar: sinFactura(recepciones) };
}

export function useFacturas(companyId: string | null) {
  const carga = useAsyncData<DatosFacturas>(() => (companyId ? cargar(companyId) : Promise.resolve(VACIO)), VACIO, companyId ?? '');
  const envio = useEnvio();
  // true = quedó; la lista se vuelve a cargar.
  const pagar = async (f: Factura, monto: number, pago: DatosPago) => {
    if (!companyId) return false;
    const ok = await envio.enviar((clave) => registrarPago(companyId, clave, aPayloadPago(f.proveedorId, f.id, monto, pago)));
    if (ok) carga.recargar();
    return ok;
  };
  const anotarNumero = async (f: Factura, serie: string, numero: string) => {
    if (!companyId) return false;
    const ok = await envio.enviar(() => completarDocumento(companyId, f.id, serie, numero));
    if (ok) carga.recargar();
    return ok;
  };
  // errorEnvio aparte: el de la carga pinta la lista; el del envío, un aviso.
  return { ...carga, enviando: envio.enviando, errorEnvio: envio.error, cerrarError: envio.cerrarError, pagar, anotarNumero };
}
