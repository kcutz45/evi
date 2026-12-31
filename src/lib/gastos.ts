/**
 * gastos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de los gastos: textos por tipo, qué falta en los
 *            formularios, lo que se envía a la base, los totales del mes y
 *            el aviso de los gastos fijos.
 *
 * POR QUÉ EXISTE: Pedido del dueño (30-dic-2026). Las pantallas solo pintan.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/porPagar.ts, lib/dates.ts, lib/panelHoy.ts
 * USADO EN:   services/erp/gastoService.ts, components/erp/gastos/*,
 *             hooks/useNotificaciones.ts, hooks/useDetalleAviso.ts, lib/calendarioDia.ts
 * ---------------------------------------------------------------
 */
import { sumarDias } from './calendarioPedidos';
import { CENTAVOS } from './constants';
import { fechaCorta } from './dates';
import type { RenglonAviso } from './detalleAvisos';
import { formatCurrency, leerMonto } from './formatCurrency';
import type { TareaHoy } from './panelHoy';
import { montoTexto } from './porPagar';
import { RUTA_GASTOS, rutaPagarFijo } from './routes';
import type { CategoriaElegida, FijoPorPagar, FormaFijo, FormaGasto, Gasto, GastoFijo, MesDeGastos, TipoGasto } from '@/types/gastos';

export const TIPOS_GASTO: TipoGasto[] = ['fijo', 'variable', 'otro'];
export const TEXTO_TIPO_GASTO: Record<TipoGasto, { uno: string; varios: string }> = {
  fijo: { uno: 'Fijo', varios: 'Fijos' }, variable: { uno: 'Variable', varios: 'Variables' }, otro: { uno: 'Otro', varios: 'Otros' },
};

export const CADA_MESES = [
  { valor: '1', texto: 'Cada mes' }, { valor: '2', texto: 'Cada 2 meses' }, { valor: '3', texto: 'Cada 3 meses' },
  { valor: '6', texto: 'Cada 6 meses' }, { valor: '12', texto: 'Cada año' },
];
export const textoCada = (meses: number) => CADA_MESES.find((c) => c.valor === String(meses))?.texto ?? '';

const NOMBRE_MINIMO = 2;
const LARGO_CATEGORIA = 40;
export { LARGO_CATEGORIA };

const faltaCategoria = (c: CategoriaElegida) => {
  if (c.categoriaNueva !== null) return c.categoriaNueva.trim().length < NOMBRE_MINIMO ? 'Ingrese el nombre de la categoría.' : null;
  return c.categoriaId ? null : 'Seleccione la categoría.';
};
const faltaMonto = (monto: string) => (leerMonto(monto) ? null : 'Ingrese el monto (solo números).');

export function faltaEnGasto(f: FormaGasto): string | null {
  return faltaMonto(f.monto) ?? faltaCategoria(f) ?? (f.cuentaId ? null : 'Seleccione la cuenta de origen.') ?? (f.fecha ? null : 'Ingrese la fecha.');
}

export function faltaEnFijo(f: FormaFijo): string | null {
  return faltaCategoria(f) ?? faltaMonto(f.monto) ?? (f.vence ? null : 'Ingrese la fecha del próximo pago.');
}

const categoriaPayload = (c: CategoriaElegida) => (c.categoriaNueva === null
  ? { category_id: c.categoriaId } : { category_name: c.categoriaNueva.trim(), kind: c.tipo });

export const aPayloadGasto = (f: FormaGasto, fijo?: GastoFijo) => ({
  ...categoriaPayload(f), amount: montoTexto(leerMonto(f.monto) ?? 0), money_account_id: f.cuentaId, expense_date: f.fecha,
  description: f.detalle.trim() || (fijo?.nombre ?? ''),
  ...(f.comprobante.trim() ? { receipt: f.comprobante.trim() } : {}),
  ...(fijo ? { recurring_id: fijo.id, recurring_due: fijo.vence } : {}),
});

export const aPayloadFijo = (f: FormaFijo, id?: string) => ({
  ...(id ? { id } : {}), ...categoriaPayload(f), name: f.nombre.trim(), amount: montoTexto(leerMonto(f.monto) ?? 0),
  next_due: f.vence, every_months: f.cada,
});

export interface TotalesGastos { total: number; porTipo: Record<TipoGasto, { monto: number; cuantos: number }>; sinClasificar: number }

// En centavos: sumar decimales arrastra errores.
const sumar = (lista: { monto: number }[]) => lista.reduce((t, g) => t + Math.round(g.monto * CENTAVOS), 0) / CENTAVOS;

export function totalesDelMes(m: MesDeGastos): TotalesGastos {
  const vigentes = m.gastos.filter((g) => !g.anulado);
  const de = (tipo: TipoGasto) => { const suyos = vigentes.filter((g) => g.tipo === tipo); return { monto: sumar(suyos), cuantos: suyos.length }; };
  return {
    total: sumar([...vigentes, ...m.sinClasificar]), sinClasificar: sumar(m.sinClasificar),
    porTipo: { fijo: de('fijo'), variable: de('variable'), otro: de('otro') },
  };
}

export type FiltroGastos = 'todos' | TipoGasto;
export type RenglonGasto = { clase: 'gasto'; gasto: Gasto } | { clase: 'suelto'; id: string; descripcion: string; monto: number; fecha: string };

// Lo que salió sin categoría va con «Otros», para que ningún monto quede fuera de la lista.
export function renglonesDelMes(m: MesDeGastos, filtro: FiltroGastos): RenglonGasto[] {
  const gastos = m.gastos.filter((g) => filtro === 'todos' || g.tipo === filtro).map((gasto): RenglonGasto => ({ clase: 'gasto', gasto }));
  const sueltos = filtro === 'todos' || filtro === 'otro' ? m.sinClasificar.map((s): RenglonGasto => ({ clase: 'suelto', ...s })) : [];
  const fecha = (r: RenglonGasto) => (r.clase === 'gasto' ? r.gasto.fecha : r.fecha);
  return [...gastos, ...sueltos].sort((a, b) => fecha(b).localeCompare(fecha(a)));
}

export const CLAVE_FIJOS = 'gastos-fijos';
// Con cuántos días de anticipación se avisa.
export const AVISAR_FIJO_DIAS = 3;

export const textoVence = (vence: string, hoy: string) => {
  if (vence === hoy) return 'Vence hoy';
  return `${vence < hoy ? 'Venció' : 'Vence'} el ${fechaCorta(vence, hoy)}`;
};

export function tareaDeFijos(fijos: FijoPorPagar[], hoy: string): TareaHoy[] {
  const lista = fijos.filter((f) => f.vence <= sumarDias(hoy, AVISAR_FIJO_DIAS));
  const primero = lista[0];
  if (!primero) return [];
  return [{
    clave: CLAVE_FIJOS, titulo: `${lista.length} ${lista.length === 1 ? 'gasto fijo por pagar' : 'gastos fijos por pagar'}`,
    detalle: `${primero.nombre}. ${textoVence(primero.vence, hoy)}.`, href: RUTA_GASTOS, tono: primero.vence <= hoy ? 'aviso' : 'normal',
  }];
}

export const renglonesDeFijos = (fijos: FijoPorPagar[], hoy: string): RenglonAviso[] => fijos.map((f) => ({
  id: f.id, titulo: f.nombre, href: rutaPagarFijo(f.id), detalle: `${formatCurrency(f.monto)} · ${textoVence(f.vence, hoy)}`,
}));
