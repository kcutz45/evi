/**
 * useRecibirYPagar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Al recibir un pedido («Llegó todo» o «Llegó distinto»),
 *            guardar en un solo toque la mercadería y, si la persona
 *            puede, también la compra y su pago («¿Ya le pagaste?»).
 *
 * POR QUÉ EXISTE: Antes, recibir y pagar eran dos pantallas (Recibir
 *            mercadería y Registrar compra). El dueño pidió menos pasos
 *            (ronda 19). Reusa useCompraDirecta, que ya guarda
 *            recepción, compra y pago en ese orden y reintenta sin repetir.
 *            El Bodeguero recibe pero no paga: para él solo entra la
 *            mercadería y la compra queda para el Dueño o el Gerente.
 *
 * DEPENDE DE: hooks/useCompraDirecta.ts, hooks/useRecepcion.ts
 * USADO EN:   app/(erp)/compras/recibir/page.tsx (ronda 19)
 * ---------------------------------------------------------------
 */
'use client';

import type { Proveedor } from '@/types/compras';
import { useCompraDirecta } from './useCompraDirecta';
import type { FormaRecepcion } from './useRecepcion';

/** recibido: solo entró la mercadería; pagada / parcial / credito: también quedó la compra. */
export type ResultadoRecibir = 'recibido' | 'pagada' | 'parcial' | 'credito' | null;

export function useRecibirYPagar(companyId: string, forma: FormaRecepcion, proveedor: Proveedor | undefined, puedePagar: boolean, acordado?: string | null) {
  // Documento y pago empiezan como siempre con ese proveedor: a crédito si da días, si no de contado.
  const compra = useCompraDirecta(companyId, proveedor, forma.total, false, acordado);
  const guardar = async (): Promise<ResultadoRecibir> => {
    if (!puedePagar) return (await forma.seguir()) ? 'recibido' : null;
    return compra.guardar(forma.seguir);
  };
  return {
    /** Para «¿Ya le pagaste?»: compra.doc.modalidad, compra.cambiar, compra.pago, compra.cuentas… (null si no puede pagar). */
    compra: puedePagar ? compra : null,
    guardar,
    enviando: forma.enviando || compra.enviando,
    error: forma.error ?? (puedePagar ? compra.error : null),
    cerrarError: () => { forma.cerrarError(); compra.cerrarError(); },
  };
}
