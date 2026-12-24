/**
 * panelHoy.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Forma del resumen de «Hoy» (Zod) y las cuentas puras que
 *            lo vuelven texto: la comparación contra ayer o contra el mes
 *            pasado y la lista de lo que hay que hacer hoy.
 *
 * POR QUÉ EXISTE: El cliente pidió que el Panel diga «qué vas a hacer
 *            hoy». La base de datos manda solo números y cada sección
 *            llega si el rol tiene permiso; aquí se decide qué renglón se
 *            muestra, con qué palabras y a qué pantalla lleva.
 *
 * DEPENDE DE: zod, lib/formatCurrency.ts, lib/routes.ts, lib/panelBloques.ts
 * USADO EN:   services/erp/panelService.ts, components/erp/panel/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { formatCurrency } from '@/lib/formatCurrency';
import { dineroPanelSchema, preferenciaPanelSchema, recibidoPanelSchema } from '@/lib/panelBloques';
import { RUTA_CAJA, RUTA_CLIENTES, RUTA_INVENTARIO, RUTA_POR_PAGAR, RUTA_RECIBIR } from '@/lib/routes';

const monto = z.coerce.number();
const cuenta = z.coerce.number().int();

const ventasHoySchema = z.object({
  hoy: monto,
  ventas_hoy: cuenta,
  ayer_a_esta_hora: monto,
  mes: monto,
  mes_anterior_a_la_fecha: monto,
  dias: z.array(z.object({ fecha: z.string(), total: monto })).nullable().transform((d) => d ?? []),
  top: z.array(z.object({ producto: z.string(), unidades: monto, unidad: z.string(), total: monto })),
});

const tareasSchema = z.object({
  bajo_minimo: cuenta.optional(),
  pedidos_hoy: cuenta.optional(),
  pedidos_atrasados: cuenta.optional(),
  pedidos_en_camino: cuenta.optional(),
  cobros_vencidos: cuenta.optional(),
  cobros_vencidos_monto: monto.optional(),
  pagos_semana: cuenta.optional(),
  pagos_semana_monto: monto.optional(),
  pagos_vencidos: cuenta.optional(),
  turno_abierto_desde: z.string().nullable().optional(),
  // SQL 46: totales para las cifras de arriba (solo con su permiso).
  deuda_total: monto.optional(),
  fiado_total: monto.optional(),
});

export const panelHoySchema = z.object({
  fecha: z.string(),
  ventas: ventasHoySchema.nullable(),
  tareas: tareasSchema,
  // SQL 46. Opcionales: una base sin el 46 no los manda; null = sin permiso.
  dinero: dineroPanelSchema.nullable().optional(),
  recibido: recibidoPanelSchema.nullable().optional(),
  preferencia: preferenciaPanelSchema.nullable().optional(),
});

export type PanelHoy = z.infer<typeof panelHoySchema>;
export type VentasHoy = z.infer<typeof ventasHoySchema>;
export type TareasDeHoy = z.infer<typeof tareasSchema>;

export type Tono = 'aviso' | 'normal' | 'listo';
export interface TareaHoy {
  clave: string;
  titulo: string;
  detalle: string;
  href: string;
  tono: Tono;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const cifra = new Intl.NumberFormat('es-GT', { maximumFractionDigits: 3 });

/** 1 unidad · 12 unidades · 2.5 libras (la unidad llega en singular desde la base). */
export function cantidadConUnidad(n: number, unidad: string): string {
  const varias = /[aeiouáéíóú]$/.test(unidad) ? `${unidad}s` : `${unidad}es`;
  return `${cifra.format(n)} ${n === 1 ? unidad : varias}`;
}

/** «+12 %» / «−5 %» contra la base; null si la base es cero (no hay contra qué comparar). */
export function variacion(actual: number, base: number): { texto: string; sube: boolean } | null {
  if (base <= 0) return null;
  const pct = Math.round(((actual - base) / base) * 100);
  return { texto: `${pct >= 0 ? '+' : '−'}${Math.abs(pct)} %`, sube: pct >= 0 };
}

function tareasDeCompras(t: TareasDeHoy): TareaHoy[] {
  const lista: TareaHoy[] = [];
  const atrasados = t.pedidos_atrasados ?? 0;
  const hoy = t.pedidos_hoy ?? 0;
  if (atrasados > 0) {
    lista.push({ clave: 'atrasados', titulo: plural(atrasados, 'pedido atrasado', 'pedidos atrasados'),
      detalle: 'Ya pasó la fecha en que debían llegar. Llamá al proveedor o recibilo.', href: RUTA_RECIBIR, tono: 'aviso' });
  }
  if (hoy > 0) {
    lista.push({ clave: 'llegan-hoy', titulo: `${plural(hoy, 'pedido llega', 'pedidos llegan')} hoy`,
      detalle: 'Tené lista la bodega para recibirlos.', href: RUTA_RECIBIR, tono: 'normal' });
  }
  const bajos = t.bajo_minimo ?? 0;
  if (bajos > 0) {
    lista.push({ clave: 'bajo-minimo', titulo: `${plural(bajos, 'producto', 'productos')} bajo el mínimo`,
      detalle: 'Revisá cuáles son y armá el pedido al proveedor.', href: `${RUTA_INVENTARIO}?bajos=1`, tono: 'aviso' });
  }
  return lista;
}

function tareasDeDinero(t: TareasDeHoy): TareaHoy[] {
  const lista: TareaHoy[] = [];
  const cobros = t.cobros_vencidos ?? 0;
  if (cobros > 0) {
    lista.push({ clave: 'cobros', titulo: `${plural(cobros, 'cliente debe', 'clientes deben')} con plazo vencido`,
      detalle: `En total ${formatCurrency(t.cobros_vencidos_monto ?? 0)}.`, href: RUTA_CLIENTES, tono: 'aviso' });
  }
  const pagos = t.pagos_semana ?? 0;
  if (pagos > 0) {
    const vencidas = t.pagos_vencidos ?? 0;
    lista.push({ clave: 'pagos', titulo: `${plural(pagos, 'factura', 'facturas')} por pagar esta semana`,
      detalle: `${formatCurrency(t.pagos_semana_monto ?? 0)}${vencidas > 0 ? ` · ${plural(vencidas, 'ya vencida', 'ya vencidas')}` : ''}.`,
      href: RUTA_POR_PAGAR, tono: vencidas > 0 ? 'aviso' : 'normal' });
  }
  return lista;
}

/** El turno va primero: sin turno abierto, el cajero no puede vender. */
function tareaDeTurno(t: TareasDeHoy, hora: (iso: string) => string): TareaHoy[] {
  if (t.turno_abierto_desde === undefined) return [];
  if (t.turno_abierto_desde === null) {
    return [{ clave: 'turno', titulo: 'No tenés turno abierto', detalle: 'Abrí la caja con el fondo antes de vender.', href: RUTA_CAJA, tono: 'aviso' }];
  }
  return [{ clave: 'turno', titulo: `Tu turno está abierto desde las ${hora(t.turno_abierto_desde)}`,
    detalle: 'Al terminar, contá el efectivo y cerrá el turno.', href: RUTA_CAJA, tono: 'listo' }];
}

export function tareasDeHoy(t: TareasDeHoy, hora: (iso: string) => string): TareaHoy[] {
  return [...tareaDeTurno(t, hora), ...tareasDeCompras(t), ...tareasDeDinero(t)];
}
