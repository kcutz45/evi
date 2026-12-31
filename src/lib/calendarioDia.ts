/**
 * calendarioDia.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras del calendario del Dashboard: junta pedidos por
 *            hacer, entregas, pagos, cobros y vencimientos en un solo
 *            tipo de evento, y los reparte en los siete días.
 *
 * POR QUÉ EXISTE: La dueña pidió ver en un calendario lo que debe tener en
 *            cuenta cada día (27-dic-2026). Lo que ya se pasó de fecha y
 *            sigue pendiente se muestra hoy: es cuando se puede resolver.
 *
 * DEPENDE DE: lib/calendarioPedidos.ts, lib/festivos.ts, lib/routes.ts, lib/panelHoy.ts
 * USADO EN:   services/erp/calendarioService.ts, hooks/useCalendarioDia.ts,
 *             components/erp/panel/calendario/*
 * ---------------------------------------------------------------
 */
import { diaISO, eventosDelDia, sumarDias, TEXTO_FORMA } from '@/lib/calendarioPedidos';
import { enPlural } from '@/lib/catalogo';
import { DIAS_POR_SEMANA } from '@/lib/constants';
import { festivoDe } from '@/lib/festivos';
import { formatCurrency } from '@/lib/formatCurrency';
import type { TareasDeHoy } from '@/lib/panelHoy';
import { rutaAbonarCliente, RUTA_COMPRA_DIRECTA, RUTA_EN_CAMINO, rutaCuentaProveedor, rutaPedidoNuevo, rutaProducto, rutaPagarFijo, rutaRecibirPedido } from '@/lib/routes';
import type { Proveedor } from '@/types/compras';
import type { FijoPorPagar } from '@/types/gastos';

export const TIPOS_CALENDARIO = ['llega', 'pedir', 'pagar', 'cobrar', 'vence'] as const;
export type TipoCalendario = (typeof TIPOS_CALENDARIO)[number];

// `filtro`: en las pastillas. `que`: en cada evento. `accion`: el botón del detalle.
export const TEXTO_TIPO: Record<TipoCalendario, { filtro: string; que: string; accion: string }> = {
  llega: { filtro: 'Entregas', que: 'Llega', accion: 'Recibir' },
  pedir: { filtro: 'Pedidos', que: 'Pedir', accion: 'Hacer pedido' },
  pagar: { filtro: 'Pagos', que: 'Pagar', accion: 'Pagar' },
  cobrar: { filtro: 'Cobros', que: 'Cobrar', accion: 'Cobrar' },
  vence: { filtro: 'Vencimientos', que: 'Vence', accion: 'Ver producto' },
};

// paga: la fecha acordada, mientras no llega nada; al recibir ya la lleva la compra.
export interface PedidoCalendario { id: string; proveedorId: string; numero: string; llega: string; creado: string; abierto: boolean; paga: string | null }
// Una factura por pagar o una venta al crédito por cobrar.
export interface SaldoCalendario { quienId: string; quien: string; vence: string; saldo: number }
export interface LoteCalendario { productoId: string; producto: string; vence: string; cantidad: number }
export interface VisitaCalendario { id: string; proveedorId: string; nombre: string; linea: string | null; dias: number[] }

export interface DatosCalendario {
  proveedores: Proveedor[];
  visitas: VisitaCalendario[];
  pedidos: PedidoCalendario[];
  pagos: SaldoCalendario[];
  cobros: SaldoCalendario[];
  lotes: LoteCalendario[];
  // Opcional: la semana guardada en el dispositivo antes de este cambio no los trae.
  fijos?: FijoPorPagar[];
}

export const CALENDARIO_VACIO: DatosCalendario = { proveedores: [], visitas: [], pedidos: [], pagos: [], cobros: [], lotes: [] };

export interface EventoCalendario {
  id: string;
  tipo: TipoCalendario;
  titulo: string;
  detalle: string;
  // La fecha real, si ya pasó y sigue pendiente.
  atrasadoDesde: string | null;
  // El pedido de ese día ya se hizo.
  hecho: boolean;
  href: string;
  accion: string;
}

// `festivo`: el nombre del asueto, si lo es.
export interface DiaDelCalendario { fecha: string; festivo: string | null; eventos: EventoCalendario[] }

// today_panel solo manda la clave de cada tarea a quien tiene ese permiso.
// Los cobros, además, solo a quien ve todas las ventas (el Cajero vería una parte).
export function tiposPermitidos(t: TareasDeHoy, decide: boolean): TipoCalendario[] {
  const recibe = t.pedidos_en_camino !== undefined;
  const pide = t.bajo_minimo !== undefined;
  const permitido: Record<TipoCalendario, boolean> = {
    llega: recibe, pedir: pide, vence: recibe || pide,
    pagar: t.pagos_semana !== undefined, cobrar: decide && t.cobros_vencidos !== undefined,
  };
  return TIPOS_CALENDARIO.filter((k) => permitido[k]);
}

// Dónde se pinta: en su día o, si ya pasó y sigue pendiente, hoy.
const diaVisible = (fecha: string, hoy: string) => (fecha < hoy ? hoy : fecha);
const atraso = (fecha: string, hoy: string) => (fecha < hoy ? fecha : null);

function entregas(d: DatosCalendario, fecha: string, hoy: string): EventoCalendario[] {
  const nombre = new Map(d.proveedores.map((p) => [p.id, p.nombre]));
  return d.pedidos.filter((p) => p.abierto && diaVisible(p.llega, hoy) === fecha).map((p) => ({
    id: `llega-${p.id}`, tipo: 'llega', titulo: nombre.get(p.proveedorId) ?? 'Proveedor', detalle: `Pedido ${p.numero}`,
    atrasadoDesde: atraso(p.llega, hoy), hecho: false, href: rutaRecibirPedido(p.id), accion: TEXTO_TIPO.llega.accion,
  }));
}

function porPedir(d: DatosCalendario, fecha: string): EventoCalendario[] {
  const pedidos = new Set(d.pedidos.filter((p) => p.creado === fecha).map((p) => p.proveedorId));
  const activos = new Map(d.proveedores.filter((p) => !p.archivado).map((p) => [p.id, p.nombre]));
  const visitas = d.visitas.filter((v) => activos.has(v.proveedorId) && v.dias.includes(diaISO(fecha)));
  // Si pasa un visitador, se muestra la persona y no se repite el proveedor.
  const conVisita = new Set(visitas.map((v) => v.proveedorId));
  const deVisitas = visitas.map((v): EventoCalendario => ({
    id: `visita-${v.id}`, tipo: 'pedir', titulo: activos.get(v.proveedorId) ?? '', detalle: ['Pasa ' + v.nombre, v.linea].filter(Boolean).join(' · '),
    atrasadoDesde: null, hecho: pedidos.has(v.proveedorId), href: rutaPedidoNuevo(v.proveedorId, v.id), accion: TEXTO_TIPO.pedir.accion,
  }));
  const deProveedores = eventosDelDia(d.proveedores, fecha).filter((e) => e.tipo === 'pedir' && !conVisita.has(e.proveedorId)).map((e): EventoCalendario => {
    const mercado = e.forma === 'mercado';
    return {
      id: `pedir-${e.proveedorId}`, tipo: 'pedir', titulo: e.proveedor, detalle: TEXTO_FORMA[e.forma].pedir,
      atrasadoDesde: null, hecho: pedidos.has(e.proveedorId), href: mercado ? RUTA_COMPRA_DIRECTA : rutaPedidoNuevo(e.proveedorId),
      accion: mercado ? 'Registrar compra' : TEXTO_TIPO.pedir.accion,
    };
  });
  return [...deVisitas, ...deProveedores];
}

// Varios documentos de la misma persona el mismo día son un solo renglón.
function saldos(tipo: 'pagar' | 'cobrar', lista: SaldoCalendario[], fecha: string, hoy: string): EventoCalendario[] {
  const grupos = new Map<string, SaldoCalendario[]>();
  for (const s of lista) {
    if (diaVisible(s.vence, hoy) === fecha) grupos.set(s.quienId, [...(grupos.get(s.quienId) ?? []), s]);
  }
  const documento = tipo === 'pagar' ? 'factura' : 'venta';
  return [...grupos].map(([quienId, suyas]) => {
    const total = formatCurrency(suyas.reduce((t, s) => t + s.saldo, 0));
    const primera = suyas.reduce((min, s) => (s.vence < min ? s.vence : min), fecha);
    return {
      id: `${tipo}-${quienId}`, tipo, titulo: suyas[0]?.quien ?? '',
      detalle: suyas.length > 1 ? `${total} · ${suyas.length} ${enPlural(suyas.length, documento)}` : total,
      atrasadoDesde: atraso(primera, hoy), hecho: false, href: tipo === 'pagar' ? rutaCuentaProveedor(quienId) : rutaAbonarCliente(quienId),
      accion: TEXTO_TIPO[tipo].accion,
    };
  });
}

function pagosAcordados(d: DatosCalendario, fecha: string): EventoCalendario[] {
  const nombre = new Map(d.proveedores.map((p) => [p.id, p.nombre]));
  return d.pedidos.filter((p) => p.paga === fecha).map((p) => ({
    id: `acordado-${p.id}`, tipo: 'pagar', titulo: nombre.get(p.proveedorId) ?? 'Proveedor', detalle: `Pedido ${p.numero}, sin recibir`,
    atrasadoDesde: null, hecho: false, href: RUTA_EN_CAMINO, accion: 'Ver por recibir',
  }));
}

// Se distinguen de las facturas por su id: el aviso de facturas no los cuenta.
export const ID_FIJO = 'fijo-';
function gastosFijos(fijos: FijoPorPagar[], fecha: string, hoy: string): EventoCalendario[] {
  return fijos.filter((f) => diaVisible(f.vence, hoy) === fecha).map((f) => ({
    id: `${ID_FIJO}${f.id}`, tipo: 'pagar', titulo: f.nombre, detalle: `Gasto fijo · ${formatCurrency(f.monto)}`,
    atrasadoDesde: atraso(f.vence, hoy), hecho: false, href: rutaPagarFijo(f.id), accion: TEXTO_TIPO.pagar.accion,
  }));
}

function vencimientos(lotes: LoteCalendario[], fecha: string, hoy: string): EventoCalendario[] {
  const grupos = new Map<string, LoteCalendario>();
  for (const l of lotes) {
    if (diaVisible(l.vence, hoy) !== fecha) continue;
    const g = grupos.get(l.productoId);
    grupos.set(l.productoId, g ? { ...g, cantidad: g.cantidad + l.cantidad, vence: l.vence < g.vence ? l.vence : g.vence } : l);
  }
  return [...grupos.values()].map((l) => ({
    id: `vence-${l.productoId}`, tipo: 'vence', titulo: l.producto, detalle: `Quedan ${l.cantidad.toLocaleString('es-GT')}`,
    atrasadoDesde: atraso(l.vence, hoy), hecho: false, href: rutaProducto(l.productoId), accion: TEXTO_TIPO.vence.accion,
  }));
}

// Primero lo atrasado, luego en el orden de TIPOS_CALENDARIO; lo ya hecho, al final.
const peso = (e: EventoCalendario) => (e.hecho ? 100 : e.atrasadoDesde ? 0 : 10) + TIPOS_CALENDARIO.indexOf(e.tipo);

// Siete días desde `desde`. Arranca en hoy y no en lunes: un domingo, la semana
// de lunes a domingo solo mostraría días que ya pasaron. `cuantos`: el mes abierto pide seis semanas.
export function semanaCalendario(d: DatosCalendario, desde: string, hoy: string, cuantos = DIAS_POR_SEMANA): DiaDelCalendario[] {
  return Array.from({ length: cuantos }, (_, i) => sumarDias(desde, i)).map((fecha) => ({
    fecha,
    festivo: festivoDe(fecha),
    eventos: [
      ...entregas(d, fecha, hoy), ...porPedir(d, fecha), ...saldos('pagar', d.pagos, fecha, hoy), ...pagosAcordados(d, fecha), ...gastosFijos(d.fijos ?? [], fecha, hoy),
      ...saldos('cobrar', d.cobros, fecha, hoy), ...vencimientos(d.lotes, fecha, hoy),
    ].sort((a, b) => peso(a) - peso(b) || a.titulo.localeCompare(b.titulo)),
  }));
}
