/**
 * panelGadgets.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras para el Panel de 6 bloques: nombres
 *            visibles de cada bloque, normalización/orden/ocultado de la
 *            preferencia del usuario y comparaciones en quetzales.
 *
 * POR QUÉ EXISTE: Separa las reglas de orden y texto de los componentes
 *            visuales (EVI_SPEC §2.1). Los tipos de datos reales viven en
 *            lib/panelBloques.ts, que no se toca aquí.
 *
 * DEPENDE DE: lib/panelBloques.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/PanelInicio.tsx, components/erp/panel/*
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import { BLOQUES_PANEL, type ClaveBloquePanel, type PreferenciaPanel } from '@/lib/panelBloques';

export const NOMBRE_BLOQUE: Record<ClaveBloquePanel, string> = {
  cifras: 'Cifras de hoy',
  // Clave heredada (SQL 46): los avisos pasaron a la campana y su lugar lo ocupa el calendario.
  hoy: 'Calendario',
  ventas_mes: 'Ventas del mes',
  mas_vendido: 'Lo más vendido',
  recibido: 'Mercadería recibida',
  dinero: 'Dinero disponible',
};

export function normalizarPreferencia(pref?: PreferenciaPanel | null): PreferenciaPanel {
  const base = pref?.orden ?? [];
  const sinDup = base.filter((k, i) => base.indexOf(k) === i);
  const faltantes = BLOQUES_PANEL.filter((k) => !sinDup.includes(k));
  const ocultos = (pref?.ocultos ?? []).filter((k, i, arr) => arr.indexOf(k) === i);
  return { orden: [...sinDup, ...faltantes], ocultos };
}

export function moverBloque(
  pref: PreferenciaPanel,
  clave: ClaveBloquePanel,
  dir: -1 | 1,
  visibles: readonly ClaveBloquePanel[],
): PreferenciaPanel {
  const posVisible = visibles.indexOf(clave);
  const vecino = visibles[posVisible + dir];
  if (posVisible < 0 || !vecino) return pref;
  const orden = [...pref.orden];
  const iA = orden.indexOf(clave);
  const iB = orden.indexOf(vecino);
  if (iA < 0 || iB < 0) return pref;
  orden[iA] = vecino;
  orden[iB] = clave;
  return { ...pref, orden };
}

export function alternarOculto(pref: PreferenciaPanel, clave: ClaveBloquePanel): PreferenciaPanel {
  const oculto = pref.ocultos.includes(clave);
  const ocultos = oculto ? pref.ocultos.filter((k) => k !== clave) : [...pref.ocultos, clave];
  return { ...pref, ocultos };
}

/**
 * Comparación legible en quetzales y en palabras («Q600.00 más que ayer a esta hora»),
 * con porcentaje de apoyo solo cuando la base es mayor que cero.
 */
export function comparacionEnPalabras(actual: number, base: number, contra: string): {
  texto: string;
  pct: string | null;
  sube: boolean | null;
} {
  if (base <= 0) return { texto: `Sin ventas ${contra} para comparar`, pct: null, sube: null };
  const diff = Math.round((actual - base) * 100) / 100;
  if (Math.abs(diff) < 0.01) return { texto: `Igual que ${contra}`, pct: '0 %', sube: true };
  const pctNum = Math.round(((actual - base) / base) * 100);
  const sube = diff > 0;
  const verbo = sube ? 'más que' : 'menos que';
  return {
    texto: `${formatCurrency(Math.abs(diff))} ${verbo} ${contra}`,
    pct: `${sube ? '+' : '−'}${Math.abs(pctNum)} %`,
    sube,
  };
}

// Tipos temporales usados únicamente por MuestraEnRutaSeguimiento.tsx en /muestra-panel.
export type EstadoLlamadaRuta = 'sin_llamar' | 'ya_llame' | 'viene_bien' | 'con_problema';

export interface PedidoSeguimientoMuestra {
  id: string;
  numero: string;
  proveedor: string;
  telefono: string | null;
  fechaTexto: string;
  atrasado: boolean;
  resumenProductos: string;
  total: number;
  estadoLlamada: EstadoLlamadaRuta;
}

export const TEXTO_SEGUIMIENTO_RUTA: Record<EstadoLlamadaRuta, { label: string; tono: 'neutral' | 'primary' | 'mint' | 'gold' }> = {
  sin_llamar: { label: 'Sin revisar', tono: 'neutral' },
  ya_llame: { label: 'Ya llamé', tono: 'primary' },
  viene_bien: { label: 'Viene bien', tono: 'mint' },
  con_problema: { label: 'Con problema', tono: 'gold' },
};
