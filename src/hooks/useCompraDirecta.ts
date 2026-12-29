/**
 * useCompraDirecta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El paso «Documento y pago» de Nueva compra y el guardado de
 *            todo junto: la mercadería (recepción), la compra con su
 *            comprobante y, si se pagó hoy, el pago completo o una parte.
 *
 * POR QUÉ EXISTE: Antes se guardaba la mercadería y se saltaba a otra
 *            pantalla para el papel y el pago; el dueño lo pidió en un
 *            solo flujo (§20 y §21 de ERP_CAMBIOS_SESION.md). Son tres
 *            llamadas a la base con claves fijas: si una falla, reintentar
 *            sigue desde la que faltó y no repite las que ya quedaron.
 *
 * DEPENDE DE: lib/compraDirecta.ts, lib/facturas.ts, lib/pagos.ts,
 *             services/erp/{compraService,facturaService,pagoService,porPagarService}.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { comoDatosCompra, documentoInicial, faltaEnDocumentoPago, montosDirecta, pagoDeHoy, type DocumentoPago } from '@/lib/compraDirecta';
import { aPayloadCompra, numeroPendiente } from '@/lib/facturas';
import { aPagoFactura, cambiarCuenta, pagoInicial } from '@/lib/pagos';
import { separaIva } from '@/lib/proveedores';
import { nuevoUuid } from '@/lib/uuid';
import { numeroRecepcion } from '@/services/erp/compraService';
import { confirmarFactura } from '@/services/erp/facturaService';
import { listarCuentasParaPagar } from '@/services/erp/pagoService';
import { pagarProveedor } from '@/services/erp/porPagarService';
import type { Proveedor } from '@/types/compras';
import type { CuentaDinero, DatosPago } from '@/types/facturas';
import { useAsyncData } from './useAsyncData';

export type ResultadoDirecta = 'pagada' | 'parcial' | 'credito' | null;

// Lo que ya quedó guardado; reintentar empieza después de esto.
interface Guardado {
  recepcion: { id: string; numero: string } | null;
  factura: string | null;
}

// El papel y la forma de pago; vuelven a lo de siempre al cambiar de proveedor.
function useDocumento(proveedor: Proveedor | undefined, cuentas: CuentaDinero[], totalLineas: number, acordado?: string | null) {
  const [doc, setDoc] = useState<DocumentoPago>(() => documentoInicial(proveedor, acordado));
  // null = el total sigue a los productos; al escribirlo queda fijo.
  const [totalEscrito, setTotalEscrito] = useState<string | null>(null);
  const [pago, setPago] = useState<DatosPago>(() => pagoInicial(cuentas));
  useEffect(() => setDoc(documentoInicial(proveedor, acordado)), [proveedor, acordado]);
  useEffect(() => { if (cuentas.length > 0) setPago((p) => (p.cuentaId ? p : pagoInicial(cuentas))); }, [cuentas]);
  return {
    doc, pago, totalEscrito, setTotalEscrito,
    total: totalEscrito ?? totalLineas.toFixed(2),
    cambiar: (c: Partial<DocumentoPago>) => setDoc((d) => ({ ...d, ...c })),
    cambiarPago: (c: Partial<DatosPago>) => setPago((p) => (c.cuentaId ? cambiarCuenta(p, cuentas, c.cuentaId) : { ...p, ...c })),
  };
}

type Documento = ReturnType<typeof useDocumento>;

// Compra (con su comprobante) y pago, sobre una recepción ya guardada.
function useGuardarCompra(companyId: string, proveedor: Proveedor | undefined, d: Documento, separa: boolean) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cerrarError = useCallback(() => setError(null), []);
  const [hecho, setHecho] = useState<Guardado>({ recepcion: null, factura: null });
  const [claves] = useState(() => ({ compra: nuevoUuid(), pago: nuevoUuid(), pendiente: numeroPendiente() }));
  const compraYPago = async (recepcion: { id: string; numero: string }, yaRegistrada: string | null): Promise<ResultadoDirecta> => {
    if (!proveedor) return null;
    setEnviando(true);
    setError(null);
    let factura = yaRegistrada;
    try {
      if (!factura) {
        const numero = d.doc.tipo === 'sin_documento' ? await numeroRecepcion(companyId, recepcion.id) : recepcion.numero;
        const payload = aPayloadCompra(proveedor.id, [{ id: recepcion.id, numero }], comoDatosCompra(d.doc, d.total), separa, claves.pendiente);
        factura = await confirmarFactura(companyId, claves.compra, payload);
        setHecho({ recepcion, factura });
      }
      if (d.doc.modalidad === 'credito') return 'credito';
      const total = montosDirecta(d.doc, d.total, separa).total;
      await pagarProveedor(companyId, claves.pago, aPagoFactura(proveedor.id, factura, pagoDeHoy(d.doc, total), d.pago));
      return d.doc.modalidad === 'parcial' ? 'parcial' : 'pagada';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible completar el registro.');
      return null;
    } finally {
      setEnviando(false);
    }
  };
  // En ruta la compra se guarda junto con el pedido: sin entregas todavía.
  const payloadRuta = () => (proveedor ? aPayloadCompra(proveedor.id, [], comoDatosCompra(d.doc, d.total), separa, claves.pendiente) : null);
  return { enviando, error, setError, cerrarError, hecho, setHecho, compraYPago, payloadRuta };
}

// acordado: la fecha de pago fijada en el pedido.
// enRuta: lo que se guarda primero ya es la compra (con su pedido), no una recepción.
export function useCompraDirecta(companyId: string, proveedor: Proveedor | undefined, totalLineas: number, enRuta = false, acordado?: string | null) {
  const cuentas = useAsyncData<CuentaDinero[]>(() => listarCuentasParaPagar(companyId), [], companyId);
  const d = useDocumento(proveedor, cuentas.data, totalLineas, acordado);
  const [marcar, setMarcar] = useState(false);
  const separa = d.doc.tipo === 'factura' && separaIva(proveedor);
  const g = useGuardarCompra(companyId, proveedor, d, separa);
  const falta = faltaEnDocumentoPago(d.doc, d.total, d.pago);

  // guardarRecepcion: el guardado del asistente (devuelve el id o null si no se pudo).
  const guardar = async (guardarRecepcion: () => Promise<string | null>): Promise<ResultadoDirecta> => {
    if (falta || !proveedor) { setMarcar(true); g.setError(null); return null; }
    let { recepcion, factura } = g.hecho;
    if (!recepcion) {
      const id = await guardarRecepcion();
      if (!id) return null;
      // Ya sin líneas en pantalla: el total queda fijo para los reintentos.
      d.setTotalEscrito(d.total);
      recepcion = { id, numero: '' };
      factura = enRuta ? id : null;
      g.setHecho({ recepcion, factura });
    }
    return g.compraYPago(recepcion, factura);
  };
  return {
    ...d, cuentas, separa, montos: montosDirecta(d.doc, d.total, separa), falta, marcar, guardar,
    enviando: g.enviando, error: g.error, cerrarError: g.cerrarError,
    payloadRuta: g.payloadRuta, marcarFaltas: () => setMarcar(true), yaGuardada: Boolean(g.hecho.recepcion),
    // La compra ya está registrada y solo falta el pago: queda en Créditos activos.
    faltaSoloPago: Boolean(g.hecho.factura),
  };
}

export type FormaCompraDirecta = ReturnType<typeof useCompraDirecta>;
