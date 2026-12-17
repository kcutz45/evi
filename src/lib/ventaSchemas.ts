/**
 * ventaSchemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La forma (validada con Zod) de lo que devuelven las RPC
 *            de la caja: cash_session_summary y close_cash_session, ya
 *            pasada a nombres en español. La búsqueda por producto madre
 *            (pos_search) está en lib/madreSchemas.ts.
 *
 * POR QUÉ EXISTE: Esas RPC devuelven jsonb; si la base cambia de forma,
 *            el error sale aquí y no a media venta.
 *
 * DEPENDE DE: zod
 * USADO EN:   services/erp/cajaService.ts, hooks/useCaja.ts, components/erp/caja/turno/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';

const monto = z.coerce.number();

const ventaTurno = z.object({
  id: z.string(), numero: z.string().nullable(), hora: z.string().nullable(), cliente: z.string(),
  total: monto, estado: z.enum(['confirmada', 'anulada']), formas: z.array(z.string()),
});

// Cierre a ciegas: quien abrió el turno lo recibe en null (salvo el Dueño); el total
// vendido también (42_resumen_turno_a_ciegas.sql).
const detalleTurno = z.object({ fondo: monto, formas: z.record(monto), entradas: monto, salidas: monto });

const turno = z.object({
  id: z.string(), abierto_en: z.string(), abierto_por_mi: z.boolean(),
  ventas: monto, total: monto.nullable(), anuladas: monto, detalle: detalleTurno.nullable(), lista: z.array(ventaTurno),
}).transform((t) => ({
  id: t.id, abiertoEn: t.abierto_en, abiertoPorMi: t.abierto_por_mi,
  ventas: t.ventas, total: t.total, anuladas: t.anuladas, detalle: t.detalle, lista: t.lista,
}));

const porCuadrar = z.object({
  id: z.string(), abierto_en: z.string(), cerrado_en: z.string(),
  esperado: monto, contado: monto, diferencia: monto, propio: z.boolean(),
}).transform((s) => ({
  id: s.id, abiertoEn: s.abierto_en, cerradoEn: s.cerrado_en,
  esperado: s.esperado, contado: s.contado, diferencia: s.diferencia, propio: s.propio,
}));

const caja = z.object({
  id: z.string(), nombre: z.string(), ubicacion_id: z.string().nullable(), cuenta_id: z.string(),
}).transform((c) => ({ id: c.id, nombre: c.nombre, ubicacionId: c.ubicacion_id, cuentaId: c.cuenta_id }));

export const resumenCajaSchema = z.object({
  caja: caja.nullable(), turno: turno.nullable(), por_cuadrar: z.array(porCuadrar),
}).transform((r) => ({ caja: r.caja, turno: r.turno, porCuadrar: r.por_cuadrar }));

// Cierre a ciegas (35_cierre_a_ciegas.sql): a quien no supervisa la caja la
// base le devuelve solo lo que contó; esperado y diferencia los ve quien cuadra.
export const cierreCajaSchema = z.object({
  contado: monto, esperado: monto.optional(), diferencia: monto.optional(),
}).transform((c) => ({
  contado: c.contado,
  comparativo: c.esperado === undefined || c.diferencia === undefined ? null : { esperado: c.esperado, diferencia: c.diferencia },
}));

export type VentaTurno = z.output<typeof ventaTurno>;
export type DetalleTurno = z.output<typeof detalleTurno>;
export type TurnoCaja = z.output<typeof turno>;
export type TurnoPorCuadrar = z.output<typeof porCuadrar>;
export type ResumenCaja = z.output<typeof resumenCajaSchema>;
export type CierreCaja = z.output<typeof cierreCajaSchema>;
