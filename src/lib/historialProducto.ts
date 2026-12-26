/**
 * historialProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cálculos de la ficha: comparar proveedores, buscar en las
 *            compras, armar la gráfica de ventas y las mejores fechas.
 *
 * POR QUÉ EXISTE: Son funciones puras; las pestañas solo pintan.
 *
 * DEPENDE DE: lib/barras.ts, lib/dates.ts, lib/formatCurrency.ts, date-fns
 * USADO EN:   components/erp/productos/ficha/*
 * ---------------------------------------------------------------
 */
import { addDays, addMonths, differenceInCalendarDays, format, getISODay, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ValorBarra } from './barras';
import { fechaConAnio } from './dates';
import { formatCurrency } from './formatCurrency';
import type { DiaVendido } from '@/services/erp/reporteService';
import type { ComparacionProveedor, CompraProducto } from '@/types/historialProducto';

export const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Todas las palabras deben aparecer, en cualquier orden.
export function coincide(texto: string, busqueda: string): boolean {
  const donde = sinTildes(texto);
  return sinTildes(busqueda).split(/\s+/).every((p) => donde.includes(p));
}

// compras llega de la más nueva a la más vieja. Lo bonificado no es un precio.
export function compararProveedores(compras: CompraProducto[]): ComparacionProveedor[] {
  const grupos = new Map<string, CompraProducto[]>();
  compras.filter((c) => !c.bonificacion && c.costo > 0).forEach((c) => grupos.set(c.proveedorId, [...(grupos.get(c.proveedorId) ?? []), c]));
  const lista = [...grupos.entries()].flatMap(([id, cs]) => {
    const ultima = cs[0];
    if (!ultima) return [];
    return [{
      id, nombre: ultima.proveedor, ultimoCosto: ultima.costoUnidad, ultimaFecha: ultima.fecha,
      menorCosto: Math.min(...cs.map((c) => c.costoUnidad)), compras: cs.length,
    }];
  }).sort((a, b) => a.ultimoCosto - b.ultimoCosto);
  return lista.map((p, i) => ({ ...p, mejor: i === 0 && lista.length > 1 }));
}

// Con más días que estos, una barra por día ya no se distingue: va por mes.
const MAX_BARRAS_DIA = 62;

export interface SerieVentas { por: 'dia' | 'mes'; valores: ValorBarra[] }

export function serieVentas(dias: Pick<DiaVendido, 'fecha' | 'total'>[], desde: string, hasta: string): SerieVentas {
  const cuantos = differenceInCalendarDays(parseISO(hasta), parseISO(desde)) + 1;
  const por = cuantos > MAX_BARRAS_DIA ? 'mes' : 'dia';
  const largo = por === 'mes' ? 'yyyy-MM'.length : 'yyyy-MM-dd'.length;
  const totales = new Map<string, number>();
  dias.forEach((d) => { const k = d.fecha.slice(0, largo); totales.set(k, (totales.get(k) ?? 0) + d.total); });
  const mayor = Math.max(0, ...totales.values());
  const claves: string[] = [];
  const inicio = parseISO(por === 'mes' ? `${desde.slice(0, largo)}-01` : desde);
  for (let i = 0, f = inicio; format(f, 'yyyy-MM-dd') <= hasta; i += 1, f = por === 'mes' ? addMonths(inicio, i) : addDays(inicio, i)) {
    claves.push(format(f, por === 'mes' ? 'yyyy-MM' : 'yyyy-MM-dd'));
  }
  const nombre = (k: string) => (por === 'mes' ? format(parseISO(`${k}-01`), 'MMM yyyy', { locale: es }).replace('.', '') : fechaConAnio(k));
  return {
    por,
    valores: claves.map((k) => {
      const total = totales.get(k) ?? 0;
      return { clave: k, total, titulo: `${nombre(k)}: ${formatCurrency(total)}`, resaltada: total > 0 && total === mayor };
    }),
  };
}

const MEJORES = 5;
export const mejoresFechas = (dias: DiaVendido[]) => [...dias].sort((a, b) => b.total - a.total).slice(0, MEJORES);

const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function ventasPorDiaSemana(dias: DiaVendido[]): { dia: string; total: number }[] {
  return DIAS_SEMANA.map((dia, i) => ({
    dia, total: dias.filter((d) => getISODay(parseISO(d.fecha)) === i + 1).reduce((t, d) => t + d.total, 0),
  }));
}
