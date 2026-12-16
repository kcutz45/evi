/**
 * porPagarEsquemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Validar y traducir lo que mandan supplier_payables y
 *            supplier_statement (39_cuentas_por_pagar.sql) a los tipos de
 *            types/porPagar.ts.
 *
 * POR QUÉ EXISTE: Las RPC devuelven jsonb sin tipos; si la base cambia o
 *            falta correr el SQL, se avisa claro en vez de pintar a medias.
 *
 * DEPENDE DE: zod, types/porPagar.ts
 * USADO EN:   services/erp/porPagarService.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import type { DeudaProveedor, EstadoCuentaProveedor } from '@/types/porPagar';

const texto = z.string().nullable();
const numero = z.number();

const deuda = z.object({
  id: z.string(), nombre: z.string(), nit: z.string(), telefono: texto, archivado: z.boolean(),
  dias_credito: z.number().int(), debe: numero, vencido: numero, vence_7_dias: numero, al_dia: numero,
  vencido_1_30: numero, vencido_31_60: numero, vencido_mas_60: numero, documentos: z.number().int(),
  vence_primero: texto,
}).transform((d): DeudaProveedor => ({
  id: d.id, nombre: d.nombre, nit: d.nit, telefono: d.telefono, archivado: d.archivado, diasCredito: d.dias_credito,
  debe: d.debe, vencido: d.vencido, venceEnSieteDias: d.vence_7_dias, alDia: d.al_dia, vencido1a30: d.vencido_1_30,
  vencido31a60: d.vencido_31_60, vencidoMasDe60: d.vencido_mas_60, documentos: d.documentos, vencePrimero: d.vence_primero,
}));

export const deudasSchema = z.array(deuda);

const documento = z.object({
  id: z.string(), serie: texto, numero: texto, tipo: z.string(), fecha: z.string(), vence: texto,
  total: numero, pagado: numero, pendiente: numero,
});

const pago = z.object({
  id: z.string(), fecha: z.string(), creado: z.string(), monto: numero, forma: z.string(), referencia: texto,
  cuenta: z.string(), estado: z.string(), motivo_anulacion: texto, turno_abierto: z.boolean(),
  documentos: z.array(z.object({ serie: texto, numero: texto, monto: numero })),
}).transform((p) => ({
  id: p.id, fecha: p.fecha, creado: p.creado, monto: p.monto, forma: p.forma, referencia: p.referencia,
  cuenta: p.cuenta, estado: p.estado, motivoAnulacion: p.motivo_anulacion, turnoAbierto: p.turno_abierto,
  documentos: p.documentos,
}));

export const estadoCuentaProveedorSchema = z.object({
  proveedor: z.object({
    id: z.string(), nombre: z.string(), nit: z.string(), telefono: texto, archivado: z.boolean(),
    dias_credito: z.number().int(),
  }),
  pendientes: z.array(documento),
  pagos: z.array(pago),
}).transform((e): EstadoCuentaProveedor => ({
  proveedor: { ...e.proveedor, diasCredito: e.proveedor.dias_credito },
  pendientes: e.pendientes,
  pagos: e.pagos,
}));
