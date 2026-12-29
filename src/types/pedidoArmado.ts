/**
 * pedidoArmado.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El pedido que se arma por partes y lo que se acordó con el visitador.
 *
 * POR QUÉ EXISTE: Lo que se arma todavía no es un pedido: no tiene número y puede estar incompleto (63_pedido_visitador.sql).
 *
 * DEPENDE DE: types/compras.ts
 * USADO EN:   services/erp/pedidoArmadoService.ts, hooks/usePedidoArmado.ts, useAcuerdoPedido.ts
 * ---------------------------------------------------------------
 */
import type { LineaRecepcion } from './compras';

export interface PedidoArmado {
  id: string;
  // Sube con cada guardado: así no se pisa lo que cambió otra persona.
  version: number;
  proveedorId: string;
  proveedor: string;
  visitadorId: string | null;
  visitador: string | null;
  llega: string | null;
  // null = se paga al recibir.
  paga: string | null;
  notas: string;
  lineas: LineaRecepcion[];
  // Cuándo y quién lo cambió por última vez.
  cambiado: string;
  por: string | null;
}

export interface AcuerdoPedido {
  visitador: string | null;
  telefono: string | null;
  paga: string | null;
}

export interface AcuerdoGuardado extends AcuerdoPedido { pedidoId: string; entregas: string[] }
