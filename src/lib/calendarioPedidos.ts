/**
 * calendarioPedidos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras del calendario de pedidos: qué proveedor
 *            toca pedir (o ir a comprar) cada día y cuál llega, a partir
 *            de los días de pedido de cada proveedor.
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso A. El dueño lo llevaba de
 *            memoria («el martes pasa el de Bimbo, entrega el jueves»).
 *            Las fechas van como texto 'AAAA-MM-DD' y se calculan en UTC:
 *            así no se corren de día por la zona horaria.
 *
 * DEPENDE DE: lib/constants.ts, types/compras.ts
 * USADO EN:   hooks/useCalendarioPedidos.ts, components/erp/compras/pedidos/*,
 *             components/erp/compras/CamposPedido.tsx
 * ---------------------------------------------------------------
 */
import { DIAS_POR_SEMANA } from '@/lib/constants';
import type { DiasPedido, FormaPedido, Proveedor } from '@/types/compras';

export const PEDIDO_VACIO: DiasPedido = { forma: 'mensaje', dias: [], entregaEn: 1, cadaSemanas: 1, desde: null };

export const TEXTO_FORMA: Record<FormaPedido, { nombre: string; ayuda: string; pedir: string }> = {
  preventista: { nombre: 'Pasa el vendedor', ayuda: 'El preventista llega a tomar el pedido.', pedir: 'Pasa a tomar el pedido' },
  mensaje: { nombre: 'Mensaje o llamada', ayuda: 'Pedido por teléfono o WhatsApp.', pedir: 'Toca pedirle' },
  mercado: { nombre: 'Voy al mercado', ayuda: 'Se compra en el lugar; no hay pedido.', pedir: 'Toca ir a comprar' },
};

// Índice 0 = lunes (ISO 1).
export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const MS_DIA = 86_400_000;
const aFecha = (iso: string) => new Date(`${iso}T00:00:00Z`);
const aTexto = (d: Date) => d.toISOString().slice(0, 10);

export const sumarDias = (iso: string, n: number) => aTexto(new Date(aFecha(iso).getTime() + n * MS_DIA));

// 1 lunes … 7 domingo.
export const diaISO = (iso: string) => ((aFecha(iso).getUTCDay() + DIAS_POR_SEMANA - 1) % DIAS_POR_SEMANA) + 1;

export const lunesDe = (iso: string) => sumarDias(iso, 1 - diaISO(iso));

export const semanaDe = (iso: string) => Array.from({ length: DIAS_POR_SEMANA }, (_, i) => sumarDias(lunesDe(iso), i));

// ¿Este día toca pedir (o ir a comprar)? Cada N semanas cuenta desde «desde».
export function tocaPedir(p: DiasPedido, iso: string): boolean {
  if (!p.dias.includes(diaISO(iso))) return false;
  if (p.cadaSemanas <= 1 || !p.desde) return true;
  const semanas = Math.round((aFecha(lunesDe(iso)).getTime() - aFecha(p.desde).getTime()) / (MS_DIA * DIAS_POR_SEMANA));
  return ((semanas % p.cadaSemanas) + p.cadaSemanas) % p.cadaSemanas === 0;
}

export type TipoEvento = 'pedir' | 'llega';

export interface EventoPedido {
  proveedorId: string;
  proveedor: string;
  forma: FormaPedido;
  tipo: TipoEvento;
}

// Lo de un día: a quién pedirle y quién llega (pedido de hace «entregaEn» días).
export function eventosDelDia(proveedores: Proveedor[], iso: string): EventoPedido[] {
  const eventos: EventoPedido[] = [];
  for (const p of proveedores) {
    if (p.archivado) continue;
    const base = { proveedorId: p.id, proveedor: p.nombre, forma: p.pedido.forma };
    if (tocaPedir(p.pedido, iso)) eventos.push({ ...base, tipo: 'pedir' });
    if (p.pedido.forma !== 'mercado' && tocaPedir(p.pedido, sumarDias(iso, -p.pedido.entregaEn))) eventos.push({ ...base, tipo: 'llega' });
  }
  return eventos.sort((a, b) => a.tipo.localeCompare(b.tipo) * -1 || a.proveedor.localeCompare(b.proveedor));
}

export interface DiaCalendario {
  fecha: string;
  eventos: EventoPedido[];
}

export const semanaDePedidos = (proveedores: Proveedor[], iso: string): DiaCalendario[] =>
  semanaDe(iso).map((fecha) => ({ fecha, eventos: eventosDelDia(proveedores, fecha) }));

// «lunes, martes y viernes».
const lista = (dias: number[]) => dias.map((d) => DIAS_LARGOS[d - 1]).join(', ').replace(/, ([^,]*)$/, ' y $1');

// «Pasa martes y viernes · llega 2 días después · cada 2 semanas».
export function resumenPedido(p: DiasPedido): string {
  if (p.dias.length === 0) return 'Sin día fijo';
  const cada = p.cadaSemanas > 1 ? ` · cada ${p.cadaSemanas} semanas` : '';
  if (p.forma === 'mercado') return `Se compra ${lista(p.dias)}${cada}`;
  const llega = p.entregaEn === 0 ? 'llega el mismo día' : `llega ${p.entregaEn} día${p.entregaEn === 1 ? '' : 's'} después`;
  return `${p.forma === 'preventista' ? 'Pasa' : 'Se pide'} ${lista(p.dias)} · ${llega}${cada}`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const diaMes = (iso: string) => ({ dia: Number(iso.slice(8, 10)), mes: MESES[Number(iso.slice(5, 7)) - 1] });

// «del 7 al 13 de diciembre» o «del 28 de diciembre al 3 de enero».
export function textoSemana(lunes: string): string {
  const a = diaMes(lunes);
  const b = diaMes(sumarDias(lunes, DIAS_POR_SEMANA - 1));
  return a.mes === b.mes ? `del ${a.dia} al ${b.dia} de ${b.mes}` : `del ${a.dia} de ${a.mes} al ${b.dia} de ${b.mes}`;
}

const fechaValida = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);
// «martes 8».
export const textoDia = (iso: string) => (fechaValida(iso) ? `${DIAS_LARGOS[diaISO(iso) - 1]} ${diaMes(iso).dia}` : 'Sin fecha');
// «martes 8 de diciembre», para un mensaje que se lee fuera de EVI.
export const textoDiaLargo = (iso: string) => (fechaValida(iso) ? `${textoDia(iso)} de ${diaMes(iso).mes}` : 'Sin fecha');
