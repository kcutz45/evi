/**
 * faltantes.ts (tipos)
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que se compró y no llegó: cómo se resolvió y el saldo a favor.
 *
 * POR QUÉ EXISTE: 61_faltantes_proveedor.sql.
 *
 * DEPENDE DE: nada
 * USADO EN:   lib/faltantes.ts, services/erp/faltantesService.ts, hooks/useFaltantes.ts, components/erp/compras/faltantes/*
 * ---------------------------------------------------------------
 */

export type FormaFaltante = 'descuento' | 'dinero' | 'perdida';

export interface FaltanteResuelto {
  id: string;
  pedido: string;
  proveedorId: string;
  como: FormaFaltante;
  monto: number;
  // Saldo a favor que todavía no se usa.
  disponible: number;
  nota: string | null;
  motivo: string;
  fecha: string;
  anulado: boolean;
  // A dónde entró el dinero.
  cuenta: string | null;
  resolvio: string | null;
  sePuedeDeshacer: boolean;
}
