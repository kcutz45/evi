/**
 * kardex.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Nombre de cada documento ("Merma ME-000002") y el saldo
 *            después de cada movimiento.
 *
 * POR QUÉ EXISTE: La base guarda movimientos de una ubicación a otra
 *            (Tienda → Pérdidas). Para la tienda importa si entró o
 *            salió y con cuánto quedó. El saldo se calcula hacia atrás
 *            desde lo que hay hoy: así cuadra aunque se lean solo los
 *            últimos movimientos.
 *
 * USADO EN:   services/erp/kardexService.ts, hooks/useKardex.ts
 * ---------------------------------------------------------------
 */
import type { FilaKardex, MovimientoKardex } from '@/types/kardex';

const NOMBRE_DOCUMENTO: Record<string, string> = {
  inicial: 'Inventario inicial', ajuste: 'Ajuste', merma: 'Merma', traslado: 'Traslado',
  sale: 'Venta', sale_void: 'Venta anulada', receipt: 'Compra', receipt_void: 'Compra anulada',
};

// tipo: el kind del documento de inventario o el document_type del movimiento.
export function nombreDocumento(tipo: string, numero: string | null): string {
  const nombre = NOMBRE_DOCUMENTO[tipo] ?? 'Documento';
  return numero ? `${nombre} ${numero}` : nombre;
}

const redondear = (n: number) => Math.round(n * 1000) / 1000;

// movimientos: del más nuevo al más viejo. saldoHoy: lo que hay en las
// ubicaciones internas ahora.
export function armarKardex(movimientos: MovimientoKardex[], internas: Set<string>, saldoHoy: number): FilaKardex[] {
  let saldo = saldoHoy;
  return movimientos.map((m) => {
    const entra = internas.has(m.aId);
    const sale = internas.has(m.deId);
    const cambio = (entra ? m.cantidad : 0) - (sale ? m.cantidad : 0);
    const fila: FilaKardex = {
      ...m, entrada: Math.max(cambio, 0), salida: Math.max(-cambio, 0), traslado: entra && sale, saldo: redondear(saldo),
    };
    saldo = redondear(saldo - cambio);
    return fila;
  });
}
