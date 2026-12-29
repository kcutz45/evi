/**
 * widgetsPanel.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué widgets puede tener el Dashboard, en qué tamaños, y las
 *            cuentas puras para moverlos, agregarlos y quitarlos.
 *
 * POR QUÉ EXISTE: El dueño quiere que cada persona diseñe su Dashboard, como
 *            los widgets del teléfono, y sume los reportes que quiera
 *            (28-dic-2026). Teléfono y computadora se acomodan aparte.
 *
 * DEPENDE DE: —
 * USADO EN:   hooks/useDisenoPanel.ts, components/erp/PanelInicio.tsx, components/erp/panel/widgets/*
 * ---------------------------------------------------------------
 */
export type TamanoWidget = 'chico' | 'mediano' | 'grande';
export type GrupoWidget = 'Hoy' | 'Dinero' | 'Reportes de 30 días';

interface Definicion { nombre: string; que: string; grupo: GrupoWidget; tamanos: readonly [TamanoWidget, ...TamanoWidget[]]; grandeSoloPc?: true }

// En teléfono, mediano y grande miden lo mismo de ancho: «grande» solo se ofrece ahí si además
// muestra más (`grandeSoloPc` marca los que no). Todo widget tiene al menos dos tamaños.
const definir = <K extends string>(w: Record<K, Definicion>) => w;

export const WIDGETS = definir({
  ventas_hoy: { nombre: 'Ventas de hoy', que: 'Lo vendido y los accesos', grupo: 'Hoy', tamanos: ['chico', 'mediano', 'grande'] },
  importante: { nombre: 'Lo importante', que: 'Pendientes de atención', grupo: 'Hoy', tamanos: ['chico', 'mediano', 'grande'], grandeSoloPc: true },
  calendario: { nombre: 'Calendario', que: 'Pendientes por día', grupo: 'Hoy', tamanos: ['chico', 'mediano', 'grande'] },
  mas_vendido: { nombre: 'Lo más vendido', que: 'Productos con más venta hoy', grupo: 'Hoy', tamanos: ['chico', 'mediano'] },
  por_agotarse: { nombre: 'Por agotarse', que: 'Productos bajo el mínimo', grupo: 'Hoy', tamanos: ['chico', 'mediano'] },
  recibido: { nombre: 'Recibido hoy', que: 'Entregas de proveedores', grupo: 'Hoy', tamanos: ['chico', 'mediano'] },
  caja: { nombre: 'Caja', que: 'Efectivo de la empresa', grupo: 'Dinero', tamanos: ['chico', 'mediano'] },
  bancos: { nombre: 'Bancos', que: 'Saldo de cada cuenta', grupo: 'Dinero', tamanos: ['chico', 'mediano'] },
  por_pagar: { nombre: 'Saldo por pagar', que: 'Saldo con proveedores', grupo: 'Dinero', tamanos: ['chico', 'mediano'] },
  por_cobrar: { nombre: 'Por cobrar', que: 'Saldo de clientes', grupo: 'Dinero', tamanos: ['chico', 'mediano'] },
  ventas_mes: { nombre: 'Ventas del mes', que: 'Gráfica por día', grupo: 'Dinero', tamanos: ['chico', 'mediano', 'grande'] },
  rep_ganancia: { nombre: 'Ganancia', que: 'Lo vendido menos su costo', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano'] },
  rep_horarios: { nombre: 'Horarios de venta', que: 'Días y horas que más vende', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano', 'grande'], grandeSoloPc: true },
  rep_categorias: { nombre: 'Categorías', que: 'Las que más se venden', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano'] },
  rep_invertir: { nombre: 'Inversión sugerida', que: 'Dejan ganancia y se agotan', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano'] },
  rep_sin_ventas: { nombre: 'Sin ventas', que: 'Mercadería detenida', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano'] },
  rep_clientes: { nombre: 'Clientes frecuentes', que: 'Frecuencia de compra de clientes', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano'] },
  rep_proveedores: { nombre: 'Compras a proveedores', que: 'Frecuencia de compra a proveedores', grupo: 'Reportes de 30 días', tamanos: ['chico', 'mediano'] },
});

export type ClaveWidget = keyof typeof WIDGETS;
export const CLAVES_WIDGET = Object.keys(WIDGETS) as ClaveWidget[];
export const GRUPOS_WIDGET: GrupoWidget[] = ['Hoy', 'Dinero', 'Reportes de 30 días'];

export interface WidgetPuesto { clave: ClaveWidget; tamano: TamanoWidget }
export type Dispositivo = 'movil' | 'pc';

const puesto = (clave: ClaveWidget, tamano: TamanoWidget): WidgetPuesto => ({ clave, tamano });

export const DISENO_ORIGINAL: Record<Dispositivo, WidgetPuesto[]> = {
  movil: [puesto('ventas_hoy', 'grande'), puesto('importante', 'mediano'), puesto('caja', 'chico'), puesto('bancos', 'chico'),
    puesto('calendario', 'mediano'), puesto('ventas_mes', 'mediano'), puesto('mas_vendido', 'mediano')],
  pc: [puesto('ventas_hoy', 'chico'), puesto('caja', 'chico'), puesto('bancos', 'chico'), puesto('por_pagar', 'chico'),
    puesto('calendario', 'grande'), puesto('ventas_mes', 'grande'), puesto('importante', 'mediano'), puesto('mas_vendido', 'mediano')],
};

export const esReporte = (clave: ClaveWidget) => WIDGETS[clave].grupo === 'Reportes de 30 días';
export const esClaveWidget = (x: string): x is ClaveWidget => x in WIDGETS;

export const tamanosDe = (clave: ClaveWidget, en: Dispositivo): TamanoWidget[] =>
  WIDGETS[clave].tamanos.filter((t) => t !== 'grande' || en === 'pc' || !('grandeSoloPc' in WIDGETS[clave]));

/** Lo guardado puede venir de otra versión: se ignora lo que ya no existe. */
export function disenoValido(lista: { clave: string; tamano: string }[], en: Dispositivo): WidgetPuesto[] {
  const vistas = new Set<string>();
  return lista.flatMap(({ clave, tamano }) => {
    if (!esClaveWidget(clave) || vistas.has(clave)) return [];
    vistas.add(clave);
    const tamanos = tamanosDe(clave, en);
    const mayor = tamanos[tamanos.length - 1] ?? 'mediano';
    return [puesto(clave, tamanos.find((t) => t === tamano) ?? mayor)];
  });
}

/** Pone un widget en el lugar de otro; los demás se corren. */
export function moverWidget(lista: WidgetPuesto[], clave: ClaveWidget, alLugarDe: ClaveWidget): WidgetPuesto[] {
  const desde = lista.findIndex((w) => w.clave === clave);
  const hasta = lista.findIndex((w) => w.clave === alLugarDe);
  const movido = lista[desde];
  if (!movido || hasta < 0 || desde === hasta) return lista;
  const resto = lista.filter((w) => w.clave !== clave);
  return [...resto.slice(0, hasta), movido, ...resto.slice(hasta)];
}

/** El tamaño que sigue al agrandar (1) o achicar (-1); null si ya no hay más. */
export function otroTamano({ clave, tamano }: WidgetPuesto, paso: 1 | -1, en: Dispositivo): TamanoWidget | null {
  const tamanos = tamanosDe(clave, en);
  return tamanos[tamanos.indexOf(tamano) + paso] ?? null;
}

export const cambiarTamano = (lista: WidgetPuesto[], clave: ClaveWidget, paso: 1 | -1, en: Dispositivo) =>
  lista.map((w) => (w.clave === clave ? { ...w, tamano: otroTamano(w, paso, en) ?? w.tamano } : w));
export const quitarWidget = (lista: WidgetPuesto[], clave: ClaveWidget) => lista.filter((w) => w.clave !== clave);
// Entra de primero: queda a la vista, justo debajo de donde se agregó.
export const agregarWidget = (lista: WidgetPuesto[], clave: ClaveWidget, tamano: TamanoWidget) => [puesto(clave, tamano), ...quitarWidget(lista, clave)];
