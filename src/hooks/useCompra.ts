/**
 * useCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Registrar la compra de una recepción en una sola pantalla:
 *            qué documento dieron (factura, recibo o nada), el número si
 *            se tiene, el total del papel y, si es de contado, pagarla
 *            ahí mismo.
 *
 * POR QUÉ EXISTE: Antes eran cuatro pasos y copiar la serie larga de la
 *            FEL. Ahora todo viene lleno (total de bodega, documento y
 *            crédito del proveedor) y casi siempre es tocar «Guardar». Si
 *            el pago falla, la compra ya quedó: reintentar solo paga.
 *
 * DEPENDE DE: lib/facturas.ts, lib/pagos.ts, lib/proveedores.ts,
 *             services/erp/facturaService.ts, services/erp/porPagarService.ts
 * USADO EN:   app/(erp)/compras/facturas/nueva/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { aPayloadCompra, datosCompraIniciales, faltaEnCompra, montosCompra, numeroPendiente, sinFactura, valorDe, venceSugerido } from '@/lib/facturas';
import { aPagoFactura, cambiarCuenta, faltaEnPago, pagoInicial } from '@/lib/pagos';
import { separaIva } from '@/lib/proveedores';
import { confirmarFactura } from '@/services/erp/facturaService';
import { pagarProveedor } from '@/services/erp/porPagarService';
import type { Proveedor, Recepcion } from '@/types/compras';
import type { CuentaDinero, DatosCompra, DatosPago } from '@/types/facturas';
import { nuevoUuid } from '@/lib/uuid';

interface Inicio {
  recepciones: Recepcion[];
  proveedores: Proveedor[];
  cuentas: CuentaDinero[];
  recepcionId: string;
  // La fecha de pago que se acordó en su pedido.
  acordado?: string | null;
}

export type ResultadoCompra = 'pagada' | 'credito' | null;

function useDatos({ recepciones, proveedores, cuentas, recepcionId, acordado }: Inicio) {
  const base = recepciones.find((r) => r.id === recepcionId && !r.facturada);
  const proveedor = proveedores.find((p) => p.id === base?.proveedorId);
  const [ids, setIds] = useState<string[]>(base ? [base.id] : []);
  const [datos, setDatos] = useState<DatosCompra>(() => datosCompraIniciales(proveedor, base ? [base] : [], acordado));
  const [totalAuto, setTotalAuto] = useState(true);
  const [pago, setPago] = useState<DatosPago>(() => pagoInicial(cuentas));
  const elegidas = recepciones.filter((r) => ids.includes(r.id));
  // "Vienen en el mismo papel": junta otra recepción del mismo proveedor.
  const alternar = (id: string) => {
    const nuevos = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    setIds(nuevos);
    if (totalAuto) setDatos((d) => ({ ...d, total: valorDe(recepciones.filter((r) => nuevos.includes(r.id))).toFixed(2) }));
  };
  const cambiar = (c: Partial<DatosCompra>) => {
    if (c.total !== undefined) setTotalAuto(false);
    setDatos((d) => {
      const n = { ...d, ...c, venceAuto: c.vence !== undefined ? false : d.venceAuto };
      return c.fecha !== undefined && n.venceAuto ? { ...n, vence: venceSugerido(n.fecha, proveedor?.diasCredito ?? 0) } : n;
    });
  };
  return {
    base, proveedor, ids, elegidas, datos, pago, alternar, cambiar,
    otras: base ? sinFactura(recepciones, base.proveedorId).filter((r) => r.id !== base.id) : [],
    cambiarPago: (c: Partial<DatosPago>) => setPago((p) => (c.cuentaId ? cambiarCuenta(p, cuentas, c.cuentaId) : { ...p, ...c })),
  };
}

export function useCompra(companyId: string, inicio: Inicio) {
  const d = useDatos(inicio);
  const [marcar, setMarcar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Estable: el aviso arma su temporizador con esta función.
  const cerrarError = useCallback(() => setError(null), []);
  const [facturaId, setFacturaId] = useState<string | null>(null);
  // Claves fijas en esta pantalla: reintentar no duplica la compra ni el pago.
  const [claves] = useState(() => ({ compra: nuevoUuid(), pago: nuevoUuid(), pendiente: numeroPendiente() }));
  // Solo entregas anteriores al SQL 65, guardadas sin IVA: así su compra cuadra.
  const separa = d.datos.tipo === 'factura' && separaIva(d.proveedor) && d.elegidas.length > 0 && d.elegidas.every((r) => !r.talCual);
  const montos = montosCompra(d.datos, separa);
  const falta = !d.base || !d.proveedor ? 'Esa recepción ya tiene su compra registrada o no existe.'
    : faltaEnCompra(d.datos) ?? (d.datos.credito ? null : faltaEnPago(d.pago, montos.total, montos.total));

  const guardar = async (): Promise<ResultadoCompra> => {
    if (falta || !d.proveedor) { setMarcar(true); return null; }
    const proveedorId = d.proveedor.id;
    setEnviando(true);
    setError(null);
    let id = facturaId;
    try {
      id ??= await confirmarFactura(companyId, claves.compra, aPayloadCompra(proveedorId, d.elegidas, d.datos, separa, claves.pendiente));
      setFacturaId(id);
      if (d.datos.credito) return 'credito';
      await pagarProveedor(companyId, claves.pago, aPagoFactura(proveedorId, id, montos.total, d.pago));
      return 'pagada';
    } catch (err) {
      const texto = err instanceof Error ? err.message : 'No se pudo guardar.';
      setError(id ? `La compra quedó registrada, pero el pago no: ${texto}` : texto);
      return null;
    } finally {
      setEnviando(false);
    }
  };
  return { ...d, separa, montos, falta, marcar, enviando, error, cerrarError, guardar, yaRegistrada: Boolean(facturaId) };
}

export type FormaCompra = ReturnType<typeof useCompra>;
