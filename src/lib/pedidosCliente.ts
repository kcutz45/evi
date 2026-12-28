/**
 * pedidosCliente.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de los pedidos de clientes: leer lo que manda la
 *            base, validar uno nuevo y escribir cuándo se entrega.
 *
 * POR QUÉ EXISTE: La pantalla avisa con palabras claras antes de llegar a la base,
 *            que vuelve a validar todo (58_pedidos_por_recaudar.sql).
 *
 * DEPENDE DE: zod, lib/fiado.ts, lib/dates.ts, lib/calendarioPedidos.ts
 * USADO EN:   services/erp/pedidoClienteService.ts, hooks/usePedidosCliente.ts,
 *            components/erp/vender/HojaPedido.tsx, components/erp/pedidosCliente/*
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { sumarDias, textoDiaLargo } from './calendarioPedidos';
import { hoyGT } from './dates';
import { validarAbono, type FormaAbono } from './fiado';
import { formatCurrency } from './formatCurrency';
import type { ItemResumen, ResumenPedido } from './resumenVenta';
import type { NuevoAbono } from '@/types/clientes';
import type { DineroPayload, LineaPedidoCliente, PedidoCliente, PorRecaudar } from '@/types/pedidosCliente';

// «Después» y «Pedido» al cobrar. Necesitan 58_pedidos_por_recaudar.sql: encender solo después de correrlo.
export const PEDIDOS_ACTIVOS: boolean = false;

const lineaSchema = z.object({
  descripcion: z.string(), variante: z.string().nullable(), cantidad: z.number(), precio: z.number(), total: z.number(),
});

export const pedidosSchema = z.array(z.object({
  id: z.string(), numero: z.string(), estado: z.enum(['apartado', 'entregado', 'cancelado']), entrega: z.string(), nota: z.string().nullable(),
  cliente_id: z.string(), cliente: z.string(), telefono: z.string().nullable(), motivo: z.string().nullable(), venta_id: z.string(),
  total: z.number(), anticipo: z.number(), pendiente: z.number().nullable(), lineas: z.array(lineaSchema).nullable(),
}).transform(({ cliente_id, venta_id, lineas, ...p }): PedidoCliente => ({ ...p, clienteId: cliente_id, ventaId: venta_id, lineas: lineas ?? [] })));

export const porRecaudarSchema = z.array(z.object({
  id: z.string(), numero: z.string(), fecha: z.string(), cliente: z.string(), nota: z.string().nullable(), turno_id: z.string().nullable(),
  entrego: z.string(), total: z.number(), pagado: z.number(), pendiente: z.number(),
}).transform(({ turno_id, ...v }): PorRecaudar => ({ ...v, turnoId: turno_id })));

export const MAX_NOTA_PEDIDO = 200;
const DIAS_MAXIMOS = 365;

export interface FormaPedidoCliente {
  entrega: string;
  nota: string;
  // null = sin anticipo.
  anticipo: FormaAbono | null;
}

export const FORMA_DINERO: FormaAbono = { monto: '', forma: 'efectivo', cuentaId: '', referencia: '' };
export const formaPedidoNuevo = (hoy: string = hoyGT()): FormaPedidoCliente => ({ entrega: sumarDias(hoy, 1), nota: '', anticipo: null });
export const ultimaEntrega = (hoy: string = hoyGT()) => sumarDias(hoy, DIAS_MAXIMOS);

export const fechaEntregaValida = (entrega: string, hoy: string = hoyGT()): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(entrega) && entrega >= hoy && entrega <= ultimaEntrega(hoy);

export interface PedidoValido { entrega: string; nota: string; anticipo: NuevoAbono | null }

export function validarPedido(clienteId: string, total: number, f: FormaPedidoCliente): { ok: true; datos: PedidoValido } | { ok: false; error: string } {
  if (!fechaEntregaValida(f.entrega)) return { ok: false, error: 'Elija una fecha de entrega desde hoy.' };
  if (!f.anticipo) return { ok: true, datos: { entrega: f.entrega, nota: f.nota.trim(), anticipo: null } };
  const a = validarAbono(clienteId, total, f.anticipo);
  return a.ok ? { ok: true, datos: { entrega: f.entrega, nota: f.nota.trim(), anticipo: a.datos } } : a;
}

export const aDinero = (a: Omit<NuevoAbono, 'clienteId'>): DineroPayload => ({
  method: a.forma, amount: a.monto.toFixed(2),
  ...(a.cuentaId ? { money_account_id: a.cuentaId } : {}), ...(a.referencia ? { reference: a.referencia } : {}),
});

export function textoEntrega(entrega: string, hoy: string = hoyGT()): string {
  if (entrega === hoy) return 'Hoy';
  if (entrega === sumarDias(hoy, 1)) return 'Mañana';
  const texto = textoDiaLargo(entrega);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const SIN_NOMBRE = ['Único', 'Estándar'];
// El sabor, si dice algo que la descripción no dice ya.
export const saborDe = (l: LineaPedidoCliente): string | null =>
  (l.variante && !SIN_NOMBRE.includes(l.variante) && !l.descripcion.includes(l.variante) ? l.variante : null);

// Los renglones del pedido como los del ticket de Vender: el mismo comprobante sirve para los dos.
export function resumenDePedido(p: PedidoCliente): ResumenPedido {
  const items = p.lineas.map((l, i): ItemResumen => {
    const sabor = saborDe(l);
    return {
      id: `${p.id}-${i}`, tipo: 'producto', titulo: l.descripcion, subtitulo: '', precio: `${l.cantidad} × ${formatCurrency(l.precio)}`,
      detalles: sabor ? [sabor] : [], monto: l.total, unidades: l.cantidad,
    };
  });
  return { items, totalUnidades: items.reduce((a, x) => a + x.unidades, 0) };
}
