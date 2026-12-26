/**
 * comboSchemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La forma (validada con Zod) de los combos que devuelven
 *            list_combos y pos_combos, y lo que se manda a save_combo.
 *
 * POR QUÉ EXISTE: 33_combos.sql devuelve jsonb; si la base cambia de
 *            forma, el error sale aquí y no a media venta.
 *            docs/ERP_PUNTO_VENTA_ESTUDIO.md §15.
 *
 * DEPENDE DE: zod, lib/madreSchemas.ts, lib/formatCurrency.ts
 * USADO EN:   services/erp/comboService.ts, lib/ticketCombo.ts, components/erp/combos/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { formatCurrency } from '@/lib/formatCurrency';
import { productoMadreSchema } from '@/lib/madreSchemas';

const numero = z.coerce.number();

const item = z.object({
  presentacion_id: z.string(), variante_id: z.string().nullable(), rol: z.enum(['paga', 'regalo']),
  producto_id: z.string(), producto: z.string(), presentacion: z.string(), variante: z.string().nullable(),
}).transform((i) => ({
  presentacionId: i.presentacion_id, varianteId: i.variante_id, rol: i.rol, productoId: i.producto_id,
  producto: i.producto, presentacion: i.presentacion, variante: i.variante,
}));

export const comboSchema = z.object({
  id: z.string(), nombre: z.string(), modo: z.enum(['regalo', 'precio']), estado: z.string(),
  paga: numero, regalo: numero.nullable(), precio: numero.nullable(), cupo_regalos: numero.nullable(),
  tope_total: numero.nullable(), tope_venta: numero.nullable(), usados: numero, items: z.array(item),
}).transform((c) => ({
  id: c.id, nombre: c.nombre, modo: c.modo, estado: c.estado, paga: c.paga, regalo: c.regalo ?? 0,
  precio: c.precio, cupoRegalos: c.cupo_regalos, topeTotal: c.tope_total, topeVenta: c.tope_venta,
  usados: c.usados, items: c.items,
}));

export const combosSchema = z.array(comboSchema);

export const combosVentaSchema = z.object({
  ubicaciones: z.array(z.object({ id: z.string(), nombre: z.string() })),
  combos: z.array(comboSchema), productos: z.array(productoMadreSchema),
});

export type Combo = z.output<typeof comboSchema>;
export type ItemCombo = Combo['items'][number];
export type RolCombo = ItemCombo['rol'];
export type CombosVenta = z.output<typeof combosVentaSchema>;

// Lo que arma la pantalla de combos para save_combo.
export interface ComboNuevo {
  nombre: string;
  modo: Combo['modo'];
  paga: number;
  regalo: number;
  precio: number | null;
  cupoRegalos: number;
  topeTotal: number | null;
  topeVenta: number | null;
  items: { presentacionId: string; varianteId: string | null; rol: RolCombo }[];
}

// Cuántos combos más se pueden vender hoy (por cupo de regalos o tope total); null = sin tope.
export function combosQueQuedan(c: Combo): number | null {
  const porCupo = c.modo === 'regalo' && c.cupoRegalos !== null && c.regalo > 0 ? Math.floor(c.cupoRegalos / c.regalo) : null;
  const porTope = c.topeTotal === null ? null : Math.max(0, c.topeTotal - c.usados);
  if (porCupo === null) return porTope;
  return porTope === null ? porCupo : Math.min(porCupo, porTope);
}

// «Pagá 6, llevá 1 de regalo» o «3 por Q25.00».
export const queEs = (c: Combo) => (c.modo === 'regalo'
  ? `Pague ${c.paga}, lleve ${c.regalo} de regalo`
  : `${c.paga} por ${formatCurrency(c.precio ?? 0)}`);
