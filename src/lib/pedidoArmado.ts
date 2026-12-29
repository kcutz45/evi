/**
 * pedidoArmado.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del pedido que se arma por partes: lo que viaja a la base, quién lo toma hoy y cuándo se paga.
 *
 * POR QUÉ EXISTE: Se usan al guardar, al enviar y al recibir (63_pedido_visitador.sql).
 *
 * DEPENDE DE: lib/calendarioPedidos.ts, lib/facturas.ts, types/pedidoArmado.ts
 * USADO EN:   hooks/useAcuerdoPedido.ts, usePedidoArmado.ts, components/erp/compras/pedidos/PedidosArmados.tsx
 * ---------------------------------------------------------------
 */
import { diaISO, textoDiaLargo } from '@/lib/calendarioPedidos';
import { enPlural } from '@/lib/catalogo';
import { venceSugerido } from '@/lib/facturas';
import { totalRecepcion } from '@/lib/recepcion';
import type { LineaRecepcion, Proveedor } from '@/types/compras';
import type { AcuerdoGuardado, PedidoArmado } from '@/types/pedidoArmado';
import type { Json } from '@/types/supabaseErp';
import type { Visitador } from '@/types/visitadores';

// El que pasa hoy; con ninguno o varios, lo elige la persona.
export function visitadorDeHoy(visitadores: Visitador[], hoy: string): string | null {
  const deHoy = visitadores.filter((v) => v.dias.includes(diaISO(hoy)));
  return deHoy.length === 1 && deHoy[0] ? deHoy[0].id : null;
}

// Con días de crédito se cuenta desde que llega; sin ellos, se paga al recibir.
export const pagoSugerido = (p: Proveedor | undefined, llega: string): string | null =>
  (p && p.diasCredito > 0 ? venceSugerido(llega, p.diasCredito) : null);

// Si la entrega se mueve después de la fecha elegida, el pago no puede quedar antes.
export const pagoValido = (paga: string | null, llega: string) => (paga !== null && paga < llega ? llega : paga);

export const textoPago = (paga: string | null) => (paga ? textoDiaLargo(paga) : 'al recibir');

export interface DatosArmado {
  id: string;
  version: number;
  proveedorId: string;
  visitadorId: string | null;
  llega: string;
  paga: string | null;
  notas: string;
  lineas: LineaRecepcion[];
}

// Las líneas van como están en pantalla, aunque les falte algo.
export const aPayloadArmado = (d: DatosArmado): Json => ({
  id: d.id, version: d.version, supplier_id: d.proveedorId, visitor_id: d.visitadorId, expected_date: d.llega, pay_date: d.paga, notes: d.notas,
  lines: d.lineas.map((l): Json => ({
    clave: l.clave, productoId: l.productoId, presentacionId: l.presentacionId, varianteId: l.varianteId, cantidad: l.cantidad, costo: l.costo,
    costoAuto: l.costoAuto, lote: l.lote, vence: l.vence,
    bonificaciones: l.bonificaciones.map((b): Json => ({
      clave: b.clave, productoId: b.productoId, presentacionId: b.presentacionId, varianteId: b.varianteId, cantidad: b.cantidad, lote: b.lote, vence: b.vence,
    })),
  })),
});

// El pedido (lib/pedidos.ts) con lo acordado y, si venía armándose, cuál era.
export const conAcuerdo = (pedido: Json, a: { visitadorId: string | null; paga: string | null }, armado: { id: string; version: number } | null): Json => ({
  ...(pedido as Record<string, Json>), visitor_id: a.visitadorId, pay_date: a.paga, draft_id: armado?.id ?? null, draft_version: armado?.version ?? null,
});

export function detalleArmado(p: PedidoArmado): string {
  const n = new Set(p.lineas.map((l) => l.productoId)).size;
  return [p.visitador, `${n} ${enPlural(n, 'producto')}`, p.paga && `Pago: ${textoDiaLargo(p.paga)}`].filter(Boolean).join(' · ');
}

export const totalArmado = (p: PedidoArmado) => totalRecepcion(p.lineas);

// La fecha que se propone al registrar la compra de una entrega ya recibida; undefined: no se acordó nada.
export const pagoDeEntrega = (acuerdos: AcuerdoGuardado[], recepcionId: string) =>
  acuerdos.find((a) => a.entregas.includes(recepcionId))?.paga;
