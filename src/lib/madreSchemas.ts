/**
 * madreSchemas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La forma (validada con Zod) de lo que devuelve pos_search:
 *            el producto madre con sus presentaciones, sus sabores con
 *            existencia por bodega y los precios.
 *
 * POR QUÉ EXISTE: pos_search (32_venta_por_madre.sql) devuelve jsonb; si
 *            la base cambia de forma, el error sale aquí y no a media
 *            venta. docs/ERP_PUNTO_VENTA_ESTUDIO.md §2.
 *
 * DEPENDE DE: zod
 * USADO EN:   services/erp/ventaService.ts, lib/ticketMadre.ts, lib/lineasMadre.ts,
 *             lib/comboSchemas.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';

const monto = z.coerce.number();
const escala = z.object({ desde: monto, precio: monto });

const presentacion = z.object({
  id: z.string(), nombre: z.string(), factor: monto, surtida: z.boolean(), precios: z.array(escala),
});

// existencias: {ubicacion_id: unidades base} solo de bodegas «se vende desde aquí».
const variante = z.object({ id: z.string(), nombre: z.string(), existencias: z.record(monto) });

const precioSabor = z.object({ variante_id: z.string(), presentacion_id: z.string(), precios: z.array(escala) })
  .transform((p) => ({ varianteId: p.variante_id, presentacionId: p.presentacion_id, precios: p.precios }));

export const productoMadreSchema = z.object({
  producto_id: z.string(), nombre: z.string(), marca: z.string().nullable(), controla_vencimiento: z.boolean(),
  habitual: z.string().nullable(), presentaciones: z.array(presentacion), variantes: z.array(variante),
  precios_sabor: z.array(precioSabor),
}).transform((p) => ({
  productoId: p.producto_id, nombre: p.nombre, marca: p.marca, controlaVencimiento: p.controla_vencimiento,
  habitual: p.habitual, presentaciones: p.presentaciones, variantes: p.variantes, preciosSabor: p.precios_sabor,
}));

const codigo = z.object({ producto_id: z.string(), presentacion_id: z.string(), variante_id: z.string().nullable() })
  .transform((c) => ({ productoId: c.producto_id, presentacionId: c.presentacion_id, varianteId: c.variante_id }));

export const busquedaMadreSchema = z.object({
  ubicaciones: z.array(z.object({ id: z.string(), nombre: z.string() })),
  codigo: codigo.nullable(), no_vendible: z.boolean(), productos: z.array(productoMadreSchema),
}).transform((b) => ({ ubicaciones: b.ubicaciones, codigo: b.codigo, noVendible: b.no_vendible, productos: b.productos }));

export type Escala = z.infer<typeof escala>;
export type Presentacion = z.infer<typeof presentacion>;
export type Variante = z.infer<typeof variante>;
export type ProductoMadre = z.output<typeof productoMadreSchema>;
export type CodigoLeido = z.output<typeof codigo>;
export type BusquedaMadre = z.output<typeof busquedaMadreSchema>;
export type Ubicacion = BusquedaMadre['ubicaciones'][number];
