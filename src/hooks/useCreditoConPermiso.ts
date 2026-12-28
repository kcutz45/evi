/**
 * useCreditoConPermiso.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Guardar algo a crédito y, si pasa el límite del cliente, pedir la
 *            autorización al Dueño y reintentar con ella.
 *
 * POR QUÉ EXISTE: Lo usan la venta y la entrega de un pedido. La autorización vale
 *            solo para esa clave y ese contenido; se guarda aquí (no en la hoja)
 *            para que cerrar y volver a abrir la hoja no la pierda.
 *
 * DEPENDE DE: lib/fiadoVenta.ts, services/erp/autorizacionService.ts
 * USADO EN:   hooks/useCobroVenta.ts, hooks/useEntregaPedido.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef } from 'react';
import { autorizacionCaida, autorizacionPedida } from '@/lib/fiadoVenta';
import { pedirAutorizacion } from '@/services/erp/autorizacionService';
import type { Json } from '@/types/supabaseErp';
import type { ResultadoFiado, VentaHecha } from '@/types/ventas';

type Contenido = { [campo: string]: Json | undefined };
export type Enviar = (guardar: (clave: string) => Promise<unknown>) => Promise<boolean>;

// olvidar: true cuando empieza otro documento (ticket vacío, pedido cerrado).
export function useCreditoConPermiso(companyId: string, olvidar: boolean, enviar: Enviar) {
  const pedida = useRef<{ contenido: string; id: string } | null>(null);
  useEffect(() => { if (olvidar) pedida.current = null; }, [olvidar]);
  const guardarConPermiso = async <T extends Contenido>(clave: string, base: T, debe: number,
    guardar: (d: T & { approvals?: { credito?: string } }) => Promise<VentaHecha>): Promise<ResultadoFiado | null> => {
    const contenido = JSON.stringify(base);
    const id = pedida.current?.contenido === contenido ? pedida.current.id : null;
    // Se llena dentro de enviar (TS no ve esa asignación si es un let suelto).
    const salida: { r: ResultadoFiado | null } = { r: null };
    const ok = await enviar(async () => {
      try {
        salida.r = { tipo: 'hecha', venta: await guardar(id ? { ...base, approvals: { credito: id } } : base) };
      } catch (err) {
        if (id && autorizacionCaida(err)) pedida.current = null;
        if (id || autorizacionPedida(err) !== 'credito') throw err;
        const autorizacionId = await pedirAutorizacion({
          companyId, tipo: 'credito', documento: 'sale', documentoId: clave, contenido: base, monto: debe, motivo: null,
        });
        pedida.current = { contenido, id: autorizacionId };
        salida.r = { tipo: 'espera', autorizacionId };
      }
    });
    if (ok && salida.r?.tipo === 'hecha') pedida.current = null;
    return ok ? salida.r : null;
  };
  return { guardarConPermiso, sigueEnEspera: () => pedida.current !== null };
}
