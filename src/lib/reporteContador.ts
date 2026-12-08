/**
 * reporteContador.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La forma del reporte del mes (validada con Zod), el IVA a
 *            pagar, los totales del libro de compras y el CSV que se le
 *            manda al contador.
 *
 * POR QUÉ EXISTE: accountant_month_report devuelve un jsonb; aquí se
 *            revisa que venga bien antes de pintarlo y se hacen las
 *            cuentas sin React, para poder probarlas.
 *
 * DEPENDE DE: zod, lib/movimientosDinero.ts
 * USADO EN:   services/erp/reporteService.ts, hooks/useReporteContador.ts,
 *             components/erp/reportes/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { TASA_IVA } from '@/lib/constants';
import { MOTIVOS } from '@/lib/movimientosDinero';
import type { MotivoMovimiento } from '@/types/facturas';

const monto = z.coerce.number();
const motivo = z.enum(Object.keys(MOTIVOS) as [MotivoMovimiento, ...MotivoMovimiento[]]);

const compra = z.object({
  id: z.string(), fecha: z.string(), tipo: z.enum(['factura', 'recibo', 'sin_documento']), serie: z.string().nullable(),
  numero: z.string().nullable(), nit: z.string().nullable(), proveedor: z.string(),
  base: monto, iva: monto, total: monto, pago: z.string(), pendiente_papel: z.boolean(),
  // Régimen del proveedor (34_correcciones_venta.sql); sin él, se asume general.
  regimen: z.enum(['general', 'pequeno', 'sin_factura']).nullish(),
});

export const reporteMesSchema = z.object({
  generado_en: z.string(),
  periodo: z.object({ desde: z.string(), hasta: z.string(), estado: z.enum(['abierto', 'cerrado']) }),
  compras: z.array(compra),
  ventas: z.object({ cantidad: monto, base: monto, iva: monto, total: monto }),
  iva: z.object({ debito: monto, credito: monto }),
  dinero: z.array(z.object({ motivo, entra: z.boolean(), cantidad: monto, total: monto })),
  movimientos: z.array(z.object({
    fecha: z.string(), cuenta: z.string(), destino: z.string().nullable(), motivo, entra: z.boolean(), monto, nota: z.string().nullable(),
  })),
  pagos: z.array(z.object({
    fecha: z.string(), proveedor: z.string(), cuenta: z.string(), metodo: z.string(),
    referencia: z.string().nullable(), monto,
  })),
  saldos: z.array(z.object({ cuenta: z.string(), tipo: z.string(), archivada: z.boolean(), saldo: monto })),
});

export type ReporteMes = z.infer<typeof reporteMesSchema>;
export type CompraReporte = ReporteMes['compras'][number];

export const TEXTO_DOCUMENTO: Record<CompraReporte['tipo'], string> = {
  factura: 'Factura', recibo: 'Recibo', sin_documento: 'Sin documento',
};

// Positivo = IVA a pagar a la SAT; negativo = remanente de crédito para el mes siguiente.
export function ivaAPagar(r: ReporteMes): number {
  return Math.round((r.iva.debito - r.iva.credito) * 100) / 100;
}

export function totalesCompras(compras: CompraReporte[]) {
  const suma = (f: (c: CompraReporte) => number) => Math.round(compras.reduce((s, c) => s + f(c), 0) * 100) / 100;
  return { base: suma((c) => c.base), iva: suma((c) => c.iva), total: suma((c) => c.total) };
}

// Documentos del mes que todavía no tienen su número real (PEND-…) o no tienen papel.
export function papelesPendientes(compras: CompraReporte[]): number {
  return compras.filter((c) => c.pendiente_papel || c.tipo === 'sin_documento').length;
}

// La factura quedó sin IVA aunque es factura: no da crédito fiscal (ver 26_corregir_iva_compra.sql).
// Solo régimen general separa IVA: Pequeño Contribuyente factura sin IVA y está bien.
export const facturaSinIva = (c: CompraReporte) =>
  c.tipo === 'factura' && c.iva === 0 && c.total > 0 && (c.regimen ?? 'general') === 'general';

// Cómo queda si se separa el IVA incluido en el total (igual que la base).
export function ivaSeparado(c: CompraReporte): { base: number; iva: number } {
  const iva = Math.round((c.total - c.total / (1 + TASA_IVA)) * 100) / 100;
  return { base: Math.round((c.total - iva) * 100) / 100, iva };
}

export function nombreMotivo(m: MotivoMovimiento): string {
  return MOTIVOS[m].nombre;
}

// Una celda de CSV: comillas si trae coma, comilla o salto de línea.
function celda(v: string | number | null): string {
  const s = v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Libro de compras en CSV (se abre en Excel). Montos sin "Q" ni comas para que sumen.
export function csvLibroCompras(compras: CompraReporte[]): string {
  const filas: (string | number | null)[][] = [
    ['Fecha', 'Documento', 'Serie', 'Número', 'NIT', 'Proveedor', 'Base', 'IVA', 'Total'],
    ...compras.map((c) => [c.fecha, TEXTO_DOCUMENTO[c.tipo], c.serie, c.numero, c.nit, c.proveedor,
      c.base.toFixed(2), c.iva.toFixed(2), c.total.toFixed(2)]),
  ];
  return filas.map((f) => f.map(celda).join(',')).join('\r\n');
}
