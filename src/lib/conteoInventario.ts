/**
 * conteoInventario.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Ajuste por conteo: la línea dice cuántas contaste y aquí
 *            se pasa a "sobran" o "faltan" contra lo que dice EVI.
 *
 * POR QUÉ EXISTE: En la tienda se cuenta el estante ("hay 13"), no se
 *            calcula la diferencia. Pedir la diferencia hacía restar a
 *            mano y equivocarse de signo.
 *
 * DEPENDE DE: lib/inventario.ts
 * USADO EN:   lib/revisionMovimiento.ts, components/erp/inventario/movimiento/*
 * ---------------------------------------------------------------
 */
import { AVISO_COMA, comaMalPuesta } from '@/lib/formatCurrency';
import { conBase } from '@/lib/inventario';
import type { Producto } from '@/types/catalogo';
import type { LineaMovimiento } from '@/types/inventario';

const redondear = (n: number) => Math.round(n * 1000) / 1000;

// '' = sin escribir; 0 sí vale (no hay ninguna). Rechaza coma decimal ("1,5").
function leer(texto: string): number | null {
  if (comaMalPuesta(texto)) return null;
  const limpio = texto.replace(/,/g, '').trim();
  if (!limpio) return null;
  const n = Number(limpio);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const factorDe = (l: LineaMovimiento, p: Producto) => p.presentaciones.find((x) => x.id === l.presentacionId)?.factor ?? 1;

// Contado menos lo que dice EVI, en unidad base. null = sin contar.
export function diferenciaConteo(l: LineaMovimiento, p: Producto, hay: number): number | null {
  const n = leer(l.cantidad);
  return n === null ? null : redondear(n * factorDe(l, p) - hay);
}

export function faltaConteo(l: LineaMovimiento, p: Producto, hay: number): string | null {
  if (comaMalPuesta(l.cantidad)) return AVISO_COMA;
  const n = leer(l.cantidad);
  if (n === null) return 'Ingrese la cantidad contada (0 si no hay ninguna).';
  if (p.tipo !== 'peso' && !Number.isInteger(n)) return 'Se cuentan enteras.';
  if (diferenciaConteo(l, p, hay) === 0) return `Sin diferencia: el sistema registra ${hay > 0 ? conBase(hay, p) : '0 unidades'}. Quite esta línea.`;
  return null;
}

// La misma línea como diferencia en la unidad base (sobra = entrada).
export function resolverConteo(l: LineaMovimiento, p: Producto, hay: number): LineaMovimiento {
  const dif = diferenciaConteo(l, p, hay);
  if (dif === null || dif === 0) return { ...l, cantidad: '' };
  const base = [...p.presentaciones].sort((a, b) => a.factor - b.factor)[0];
  const factor = base?.factor ?? 1;
  return {
    ...l, presentacionId: base?.id ?? l.presentacionId,
    cantidad: String(redondear(Math.abs(dif) / factor)), direccion: dif > 0 ? 'entrada' : 'salida',
  };
}
