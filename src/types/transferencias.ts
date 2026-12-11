/**
 * transferencias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Tipos de la cola de transferencias y depósitos que entran
 *            y hay que confirmar contra el banco.
 *
 * POR QUÉ EXISTE: Contrato entre services/erp/transferenciaService.ts
 *            (RPC de 41_confirmacion_transferencias.sql), el hook y la
 *            pestaña «Transferencias» de /caja.
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/transferencias.ts, services/erp/transferenciaService.ts,
 *             hooks/useTransferencias.ts, components/erp/caja/transferencias/*
 * ---------------------------------------------------------------
 */

export type EstadoTransferencia = 'por_confirmar' | 'confirmada' | 'no_llego';

/** Lo que se puede marcar al revisar. */
export type ResultadoRevision = Exclude<EstadoTransferencia, 'por_confirmar'>;

export interface TransferenciaEntrante {
  id: string;
  estado: EstadoTransferencia;
  monto: number;
  /** 'transferencia' | 'deposito' */
  forma: string;
  referencia: string | null;
  /** Cuenta del banco a la que dijeron que entró. */
  cuenta: string;
  creadoEn: string;
  cliente: string | null;
  /** Números de venta (V-…) que pagó. */
  ventas: string[];
  /** true si fue un abono a lo fiado y no el pago de una venta. */
  esAbono: boolean;
  /** Quién la anotó. */
  cobro: string;
  revisadoPor: string | null;
  revisadoEn: string | null;
  nota: string | null;
}
