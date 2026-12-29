/**
 * buscadorReportes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Encuentra el reporte que se pide con palabras: «ventas de ayer», «productos sin ventas», «IVA de compras».
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026) quiere escribir qué reporte necesita en vez de buscarlo entre pestañas.
 *
 * DEPENDE DE: date-fns, lib/catalogo.ts, lib/reporteVentas.ts, lib/routes.ts
 * USADO EN:   components/erp/reportes/BuscadorReportes.tsx, app/(erp)/ventas/page.tsx
 * ---------------------------------------------------------------
 */
import { addDays, format, parseISO } from 'date-fns';
import { sinTildes } from '@/lib/catalogo';
import { moverMes } from '@/lib/dates';
import { etiquetaPeriodo, periodoDeHoy, type Periodo } from '@/lib/reporteVentas';
import { RUTA_CLIENTES, RUTA_COMPRAS, RUTA_INVENTARIO, RUTA_MOVIMIENTOS, RUTA_POR_PAGAR, RUTA_REPORTE_VENTAS, RUTA_REPORTES_ERP, RUTA_VENTAS } from '@/lib/routes';

export interface OpcionReporte { id: string; titulo: string; detalle: string; href: string }
interface Reporte extends OpcionReporte { palabras: string }

const NEGOCIO = `${RUTA_REPORTES_ERP}?vista=negocio`;
const CONTADOR = `${RUTA_REPORTES_ERP}?vista=contador`;

const REPORTES: readonly Reporte[] = [
  { id: 'ventas', titulo: 'Ventas', detalle: 'Total vendido, ganancia y productos', href: RUTA_REPORTE_VENTAS, palabras: 'ventas vendido vender total ganancia utilidad ingresos facturado anuladas' },
  { id: 'registro', titulo: 'Registro de ventas', detalle: 'Cada venta del día y su total', href: RUTA_VENTAS, palabras: 'registro ventas dia historial comprobantes tickets vendido' },
  { id: 'productos', titulo: 'Productos más vendidos y su margen', detalle: 'Análisis del negocio', href: `${NEGOCIO}#productos`, palabras: 'productos articulos mas vendidos margen ganancia rentables mejores utilidad' },
  { id: 'sin-ventas', titulo: 'Mercadería sin ventas', detalle: 'Productos detenidos en existencia', href: `${NEGOCIO}#sin-ventas`, palabras: 'mercaderia productos sin ventas detenidos venden lentos estancados' },
  { id: 'invertir', titulo: 'Inversión sugerida', detalle: 'Dejan ganancia y están por agotarse', href: `${NEGOCIO}#invertir`, palabras: 'invertir inversion conviene comprar agotarse reponer' },
  { id: 'horarios', titulo: 'Horarios de venta', detalle: 'Días y horas con más ventas', href: `${NEGOCIO}#horarios`, palabras: 'horarios horas dias pico ventas' },
  { id: 'categorias', titulo: 'Ventas por categoría', detalle: 'Las que más se venden y su margen', href: `${NEGOCIO}#categorias`, palabras: 'categorias ventas margen reparto' },
  { id: 'clientes', titulo: 'Clientes frecuentes', detalle: 'Frecuencia de compra de clientes', href: `${NEGOCIO}#clientes`, palabras: 'clientes frecuentes frecuencia compran mejores' },
  { id: 'proveedores', titulo: 'Compras a proveedores', detalle: 'Frecuencia de compra a proveedores', href: `${NEGOCIO}#proveedores`, palabras: 'proveedores compras frecuencia' },
  { id: 'cobrar', titulo: 'Clientes con saldo por cobrar', detalle: 'Saldos por cliente', href: RUTA_CLIENTES, palabras: 'clientes deben deuda credito cobrar saldo fiado vencidos abonos' },
  { id: 'pagar', titulo: 'Créditos activos', detalle: 'Saldos y vencimientos por proveedor', href: RUTA_POR_PAGAR, palabras: 'creditos activos pagar cuentas proveedores deuda debo saldo vencimientos facturas' },
  { id: 'compras', titulo: 'Resumen de compras', detalle: 'Compras totales y a crédito', href: RUTA_COMPRAS, palabras: 'compras comprado gastos resumen mercaderia recibida' },
  { id: 'iva', titulo: 'Compras, ventas e IVA del mes', detalle: 'Para el contador', href: CONTADOR, palabras: 'iva impuestos sat contador contabilidad mensual' },
  { id: 'libro', titulo: 'Libro de compras', detalle: 'Para el contador', href: `${CONTADOR}#libro`, palabras: 'libro compras facturas iva contador' },
  { id: 'dinero', titulo: 'Movimientos de dinero', detalle: 'Para el contador', href: `${CONTADOR}#movs`, palabras: 'movimientos dinero caja banco bancos ingresos egresos' },
  { id: 'existencias', titulo: 'Existencias', detalle: 'Cantidad disponible por producto', href: RUTA_INVENTARIO, palabras: 'existencias inventario stock disponible agotados bodega productos' },
  { id: 'movimientos', titulo: 'Movimientos de inventario', detalle: 'Ajustes, mermas y traslados', href: RUTA_MOVIMIENTOS, palabras: 'movimientos inventario ajustes mermas traslados perdidas' },
];

const RELLENO = new Set(['reporte', 'reportes', 'informe', 'de', 'del', 'la', 'las', 'el', 'los', 'por', 'mi', 'mis', 'un', 'una', 'en', 'a', 'al', 'y', 'que', 'se', 'me', 'quiero', 'ver', 'deme', 'dame', 'necesito', 'cual', 'cuales', 'cuanto', 'cuantos', 'fue', 'son', 'con', 'para', 'todo', 'todos', 'este', 'esta']);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const LARGO_RAIZ = 4;

function mesNombrado(texto: string, hoy: string): Periodo | null {
  const i = MESES.findIndex((m) => new RegExp(`\\b${m}\\b`).test(texto));
  if (i < 0) return null;
  const inicio = (anio: number) => `${anio}-${String(i + 1).padStart(2, '0')}-01`;
  const escrito = /\b20\d{2}\b/.exec(texto)?.[0];
  const anio = Number(hoy.slice(0, 4));
  // Sin año, un mes que todavía no llega es el del año pasado.
  const fecha = inicio(escrito ? Number(escrito) : inicio(anio) > hoy ? anio - 1 : anio);
  return fecha > hoy ? null : { modo: 'mes', inicio: fecha };
}

/** El período que se nombró: hoy, ayer, este mes, mes pasado o «noviembre 2026». */
export function periodoDelTexto(crudo: string, hoy: string): Periodo | null {
  const t = sinTildes(crudo);
  if (/\bayer\b/.test(t)) return { modo: 'dia', inicio: format(addDays(parseISO(hoy), -1), 'yyyy-MM-dd') };
  if (/\bhoy\b/.test(t)) return periodoDeHoy('dia', hoy);
  const mes = periodoDeHoy('mes', hoy);
  if (/\bmes (pasado|anterior)\b/.test(t)) return { ...mes, inicio: moverMes(mes.inicio, -1) };
  return mesNombrado(t, hoy) ?? (/\bmes\b/.test(t) ? mes : null);
}

export const rutaVentasDe = (p: Periodo) => `${RUTA_VENTAS}?modo=${p.modo}&inicio=${p.inicio}`;

/** Lo que llega por la dirección se valida: puede venir escrito a mano. */
export function periodoDeRuta(modo: string | null, inicio: string | null, hoy: string): Periodo | null {
  if ((modo !== 'dia' && modo !== 'mes') || !inicio || !/^\d{4}-\d{2}-\d{2}$/.test(inicio) || inicio > hoy) return null;
  if (Number.isNaN(parseISO(inicio).getTime())) return null;
  return { modo, inicio: modo === 'mes' ? `${inicio.slice(0, 7)}-01` : inicio };
}

// «vendidos» y «venta» comparten raíz: basta con que empiecen igual.
function parecida(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  return n >= LARGO_RAIZ && (a.startsWith(b) || b.startsWith(a));
}

function puntos(r: Reporte, buscadas: string[]): number {
  const palabras = r.palabras.split(' ');
  return buscadas.filter((b) => palabras.some((p) => parecida(b, p))).length;
}

export function buscarReportes(texto: string, hoy: string, puede: (href: string) => boolean): OpcionReporte[] {
  const permitidos = REPORTES.filter((r) => puede(r.href.split('#')[0] ?? r.href));
  const periodo = periodoDelTexto(texto, hoy);
  const quitar = new Set(['hoy', 'ayer', 'mes', 'pasado', 'anterior', ...MESES]);
  const buscadas = sinTildes(texto).split(/[^a-z0-9ñ]+/).filter((p) => p && !RELLENO.has(p) && !quitar.has(p) && !/^20\d{2}$/.test(p));
  const conPeriodo = (r: Reporte): OpcionReporte => (r.id === 'ventas' && periodo
    ? { ...r, titulo: `Ventas · ${etiquetaPeriodo(periodo, hoy)}`, href: rutaVentasDe(periodo) } : r);
  if (buscadas.length === 0) return (periodo ? permitidos.filter((r) => r.id === 'ventas') : permitidos).map(conPeriodo);
  return permitidos.map((r, i) => ({ r, i, n: puntos(r, buscadas) })).filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i).map((x) => conPeriodo(x.r));
}
