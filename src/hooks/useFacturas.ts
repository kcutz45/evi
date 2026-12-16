/**
 * useFacturas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Las compras registradas (la más nueva arriba) con su
 *            proveedor, total, vencimiento y cuánto se ha pagado; más las
 *            acciones de pagar (completo o abono), anotar el número que
 *            quedó pendiente, anular una compra mal registrada o una entrega
 *            que no llegó, y ver las anuladas.
 *
 * POR QUÉ EXISTE: Lo que se le debe a cada proveedor y para cuándo. Al
 *            crédito se paga después desde aquí; el número largo de la
 *            factura se anota con calma. También trae las entregas sin
 *            registrar, para avisar qué papeles faltan.
 *
 * DEPENDE DE: services/erp/facturaService.ts, services/erp/pagoService.ts,
 *             services/erp/compraService.ts, services/erp/porPagarService.ts, lib/pagos.ts,
 *             lib/facturas.ts, hooks/useAsyncData.ts, hooks/useEnvio.ts
 * USADO EN:   app/(erp)/compras/facturas/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { sinFactura } from '@/lib/facturas';
import { aPagoFactura } from '@/lib/pagos';
import { anularEntrega, listarProveedores, listarRecepciones } from '@/services/erp/compraService';
import { anularCompra, completarDocumento, listarAnuladas, listarFacturas } from '@/services/erp/facturaService';
import { listarCuentas } from '@/services/erp/pagoService';
import { pagarProveedor } from '@/services/erp/porPagarService';
import type { Recepcion } from '@/types/compras';
import type { CuentaDinero, DatosPago, Factura, FacturaAnulada } from '@/types/facturas';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';

interface DatosFacturas {
  facturas: Factura[];
  cuentas: CuentaDinero[];
  // Entregas que entraron a bodega y todavía no tienen su compra: papel pendiente.
  sinRegistrar: Recepcion[];
  // Compras anuladas: se ven aparte, para que la lista principal tenga solo las vigentes.
  anuladas: FacturaAnulada[];
}

const VACIO: DatosFacturas = { facturas: [], cuentas: [], sinRegistrar: [], anuladas: [] };

async function cargar(companyId: string): Promise<DatosFacturas> {
  const [proveedores, cuentas] = await Promise.all([listarProveedores(companyId), listarCuentas(companyId)]);
  const [facturas, recepciones, anuladas] = await Promise.all([
    listarFacturas(companyId, proveedores), listarRecepciones(companyId, proveedores), listarAnuladas(companyId, proveedores),
  ]);
  return { facturas, cuentas, sinRegistrar: sinFactura(recepciones), anuladas };
}

export function useFacturas(companyId: string | null) {
  const carga = useAsyncData<DatosFacturas>(() => (companyId ? cargar(companyId) : Promise.resolve(VACIO)), VACIO, companyId ?? '');
  const envio = useEnvio();
  // true = quedó; la lista se vuelve a cargar.
  const pagar = async (f: Factura, monto: number, pago: DatosPago) => {
    if (!companyId) return false;
    const ok = await envio.enviar((clave) => pagarProveedor(companyId, clave, aPagoFactura(f.proveedorId, f.id, monto, pago)));
    if (ok) carga.recargar();
    return ok;
  };
  const anotarNumero = async (f: Factura, serie: string, numero: string) => {
    if (!companyId) return false;
    const ok = await envio.enviar(() => completarDocumento(companyId, f.id, serie, numero));
    if (ok) carga.recargar();
    return ok;
  };
  // Anular tiene su propio envío: el error se ve dentro de su ventana, no en el aviso.
  const envioAnular = useEnvio();
  // Devuelve cuánto dinero volvió a las cuentas, o null si no se pudo.
  const anular = async (f: Factura, motivo: string, quedaMercaderia: boolean): Promise<number | null> => {
    if (!companyId) return null;
    let devuelto = 0;
    const ok = await envioAnular.enviar(async () => { devuelto = await anularCompra(companyId, f.id, motivo, quedaMercaderia); });
    if (ok) carga.recargar();
    return ok ? devuelto : null;
  };
  // Entrega sin compra que no llegó: true = quedó anulada.
  const anularLaEntrega = async (r: Recepcion, motivo: string) => {
    if (!companyId) return false;
    const ok = await envioAnular.enviar(() => anularEntrega(companyId, r.id, motivo));
    if (ok) carga.recargar();
    return ok;
  };
  // errorEnvio aparte: el de la carga pinta la lista; el del envío, un aviso.
  return {
    ...carga, enviando: envio.enviando, errorEnvio: envio.error, cerrarError: envio.cerrarError, pagar, anotarNumero,
    anular, anularEntrega: anularLaEntrega, anulando: envioAnular.enviando, errorAnular: envioAnular.error, limpiarErrorAnular: envioAnular.cerrarError,
  };
}
