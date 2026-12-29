/**
 * ReporteChico.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cada reporte de 30 días en tamaño chico: el dato principal y
 *            una línea de apoyo.
 *
 * POR QUÉ EXISTE: El dueño quiere achicar o agrandar cualquier widget
 *            (28-dic-2026); antes varios reportes tenían un solo tamaño.
 *
 * DEPENDE DE: lib/reporteNegocio.ts, ./TarjetaChica.tsx
 * USADO EN:   ./WidgetReporte.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Clock, PackageX, Shapes, ShoppingCart, TrendingUp, Truck, Users, type LucideIcon } from 'lucide-react';
import { useMonto } from '@/hooks/useMontosOcultos';
import { DIAS_LARGOS } from '@/lib/calendarioPedidos';
import { enPlural } from '@/lib/catalogo';
import { dondeInvertir, mapaHorarios, margenDe, type Frecuente, type ReporteNegocio } from '@/lib/reporteNegocio';
import { horaTexto } from '@/lib/reporteVentas';
import { RUTA_REPORTES_ERP } from '@/lib/routes';
import type { ClaveWidget } from '@/lib/widgetsPanel';
import { TarjetaChica } from './TarjetaChica';

interface Dato { titulo: string; valor: string; detalle: string; Icon: LucideIcon; ancla: string; esNombre?: boolean; atender?: boolean }

export const hayVentasSinCosto = (r: ReporteNegocio) => r.productos.some((p) => p.costo === 0 && p.total > 0);

const NADA = 'Sin datos en 30 días';
const conInicial = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function ganancia(r: ReporteNegocio, monto: (n: number) => string): Dato {
  const margen = margenDe(r);
  const sinCosto = hayVentasSinCosto(r);
  const detalle = margen === null ? '30 días · sin costos' : sinCosto ? '30 días · hay productos sin costo' : `30 días · margen ${margen} %`;
  return { titulo: 'Ganancia', valor: monto(r.total - r.costo), detalle, atender: sinCosto, Icon: TrendingUp, ancla: '' };
}

function horario(r: ReporteNegocio): Dato {
  const { mayor } = mapaHorarios(r.horarios);
  return { titulo: 'Mejor horario', valor: mayor ? conInicial(DIAS_LARGOS[mayor.dia - 1] ?? '') : 'Sin ventas', detalle: mayor ? horaTexto(mayor.hora) : NADA, Icon: Clock, ancla: '#horarios' };
}

function sinVentas(r: ReporteNegocio, monto: (n: number) => string): Dato {
  const n = r.sin_venta.length;
  return { titulo: 'Sin ventas', valor: monto(r.sin_venta.reduce((t, p) => t + p.valor, 0)), detalle: `30 días · ${n} ${enPlural(n, 'producto')}`, Icon: PackageX, ancla: '#sin-ventas' };
}

function frecuente(titulo: string, lista: Frecuente[], Icon: LucideIcon, ancla: string): Dato {
  const [f] = lista;
  return { titulo, valor: f?.nombre ?? 'Sin compras', detalle: f ? `${f.veces} ${enPlural(f.veces, 'compra')}` : NADA, esNombre: true, Icon, ancla };
}

function datoDe(r: ReporteNegocio, clave: ClaveWidget, monto: (n: number) => string): Dato | null {
  switch (clave) {
    case 'rep_ganancia': return ganancia(r, monto);
    case 'rep_horarios': return horario(r);
    case 'rep_categorias': return { titulo: 'Categoría principal', valor: r.categorias[0]?.categoria ?? 'Sin ventas', detalle: r.categorias[0] ? monto(r.categorias[0].total) : NADA, esNombre: true, Icon: Shapes, ancla: '#categorias' };
    case 'rep_invertir': return { titulo: 'Inversión sugerida', valor: dondeInvertir(r)[0]?.p.producto ?? 'Nada por ahora', detalle: dondeInvertir(r)[0] ? 'Se vende y se agota' : 'La existencia alcanza', esNombre: true, Icon: ShoppingCart, ancla: '#invertir' };
    case 'rep_sin_ventas': return sinVentas(r, monto);
    case 'rep_clientes': return frecuente('Cliente frecuente', r.clientes, Users, '#clientes');
    case 'rep_proveedores': return frecuente('Proveedor frecuente', r.proveedores, Truck, '#proveedores');
    default: return null;
  }
}

export function ReporteChico({ r, clave }: { r: ReporteNegocio; clave: ClaveWidget }) {
  const dato = datoDe(r, clave, useMonto());
  if (!dato) return null;
  const { ancla, ...resto } = dato;
  return <TarjetaChica {...resto} href={`${RUTA_REPORTES_ERP}${ancla}`} />;
}
