/**
 * fiadoEsquemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Validar y traducir lo que mandan las RPC de clientes y
 *            autorizaciones (38_fiado_clientes.sql) a los tipos de
 *            types/clientes.ts.
 *
 * POR QUÉ EXISTE: Las RPC devuelven jsonb (sin tipos); si la base cambia
 *            o falta correr un SQL, se avisa con un mensaje claro en vez
 *            de pintar datos a medias.
 *
 * DEPENDE DE: zod, types/clientes.ts
 * USADO EN:   services/erp/fiadoService.ts, services/erp/autorizacionService.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import type { CuentaCliente, EstadoCuenta, ListaAutorizaciones } from '@/types/clientes';

const texto = z.string().nullable();
const numero = z.number();
const credito = { limite: numero, dias: z.number().int(), bloqueado: z.boolean() };

const cuenta = z.object({
  id: z.string(), nombre: z.string(), nit: z.string(), telefono: texto,
  archivado: z.boolean().optional(), ...credito,
  debe: numero, vencido: numero, vence_primero: texto,
}).transform((c): CuentaCliente => ({
  id: c.id, nombre: c.nombre, nit: c.nit, telefono: c.telefono, archivado: c.archivado ?? false,
  limite: c.limite, dias: c.dias, bloqueado: c.bloqueado, debe: c.debe, vencido: c.vencido, vencePrimero: c.vence_primero,
}));

export const cuentasSchema = z.array(cuenta);

const venta = z.object({
  id: z.string(), numero: texto, fecha: texto, vence: texto, total: numero, pagado: numero, pendiente: numero,
});

const abono = z.object({
  id: z.string(), fecha: z.string(), monto: numero.nullable(), forma: texto, referencia: texto, estado: z.string(),
  ventas: z.array(z.object({ numero: texto, monto: numero.nullable() })),
});

export const estadoCuentaSchema = z.object({
  ve_montos: z.boolean(),
  cliente: z.object({
    id: z.string(), nombre: z.string(), nit: z.string(), telefono: texto, direccion: texto,
    archivado: z.boolean(), ...credito,
  }),
  pendientes: z.array(venta),
  abonos: z.array(abono),
}).transform((e): EstadoCuenta => ({ veMontos: e.ve_montos, cliente: e.cliente, pendientes: e.pendientes, abonos: e.abonos }));

// expected_total viaja como texto dentro del payload de la venta.
const montoTexto = z.union([z.string(), z.number()]).nullable().transform((v) => {
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
});

const autorizacion = z.object({
  id: z.string(), tipo: z.string(), estado: z.string(), monto: numero.nullable(), porcentaje: numero.nullable(),
  motivo: texto, pedida_en: z.string(), decidida_en: texto, nota: texto, pidio: z.string(), mia: z.boolean(),
  cliente: texto, total: montoTexto,
  // Desde 67_solicitar_fondos.sql.
  cuenta: texto.optional(), cuenta_id: texto.optional(), proveedor: texto.optional(),
}).transform((a) => ({
  id: a.id, tipo: a.tipo, estado: a.estado, monto: a.monto, porcentaje: a.porcentaje, motivo: a.motivo,
  pedidaEn: a.pedida_en, decididaEn: a.decidida_en, nota: a.nota, pidio: a.pidio, mia: a.mia,
  cliente: a.cliente, total: a.total, cuenta: a.cuenta ?? null, cuentaId: a.cuenta_id ?? null, proveedor: a.proveedor ?? null,
}));

export const autorizacionesSchema = z.object({
  puede_decidir: z.boolean(),
  lista: z.array(autorizacion),
}).transform((l): ListaAutorizaciones => ({ puedeDecidir: l.puede_decidir, lista: l.lista }));
