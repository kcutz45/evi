/**
 * tomarDe.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: «Tomar de Bodega (12 u) y Tienda (6 u)»: de dónde sale cada producto del ticket.
 *
 * POR QUÉ EXISTE: Con varias bodegas o tiendas, quien entrega necesita saber a cuál ir (docs/PROPUESTA_COMPRAS.md, etapa 5). Con una sola no se escribe nada.
 *
 * DEPENDE DE: lib/madreSchemas.ts
 * USADO EN:   lib/resumenVenta.ts, lib/ticketAgrupado.ts, services/erp/ticketService.ts
 * ---------------------------------------------------------------
 */
import type { Ubicacion } from '@/lib/madreSchemas';

// Unidades base de un sabor que salen de una ubicación.
export interface Salida { varianteId: string; ubicacionId: string; cantidad: number }

export interface TextosTomar { cantidad: (n: number) => string; sabor: (varianteId: string) => string }

export const salidasDe = (varianteId: string, porUbicacion: Record<string, number>): Salida[] =>
  Object.entries(porUbicacion).map(([ubicacionId, cantidad]) => ({ varianteId, ubicacionId, cantidad }));

const unir = (partes: string[]) => (partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}` : partes[0] ?? '');

// ubicaciones: desde las que se vende, en orden de recorrido. El sabor se nombra solo si el renglón lleva varios.
export function textoTomarDe(salidas: Salida[], ubicaciones: Ubicacion[], t: TextosTomar): string | undefined {
  const vivas = salidas.filter((s) => s.cantidad > 0);
  if (ubicaciones.length < 2 || vivas.length === 0) return undefined;
  const lugares = ubicaciones.filter((u) => vivas.some((s) => s.ubicacionId === u.id));
  if (lugares.length === 0) return undefined;
  if (lugares.length === 1) return `Tomar de ${lugares[0]?.nombre ?? ''}`;
  // Cada cantidad queda junta con su unidad al cortar el renglón.
  const junto = (n: number) => t.cantidad(n).replace(/ /g, '\u00a0');
  const varios = new Set(vivas.map((s) => s.varianteId)).size > 1;
  return `Tomar de ${unir(lugares.map((u) => {
    const suyas = new Map<string, number>();
    for (const s of vivas) if (s.ubicacionId === u.id) suyas.set(s.varianteId, (suyas.get(s.varianteId) ?? 0) + s.cantidad);
    return `${u.nombre} (${[...suyas].map(([v, n]) => (varios ? `${junto(n)} de ${t.sabor(v)}` : junto(n))).join(', ')})`;
  }))}`;
}

// De una venta guardada se sabe cuánto salió de cada lugar por sabor, no por línea: se reparte en el orden del ticket.
export function repartirSalidas(movimientos: Salida[]) {
  const quedan = movimientos.map((m) => ({ ...m }));
  return (varianteId: string, cantidad: number): Salida[] => {
    const tomadas: Salida[] = [];
    let falta = cantidad;
    for (const m of quedan) {
      if (falta <= 0) break;
      const toma = m.varianteId === varianteId ? Math.min(falta, m.cantidad) : 0;
      if (toma <= 0) continue;
      m.cantidad -= toma;
      falta -= toma;
      tomadas.push({ ...m, cantidad: toma });
    }
    return tomadas;
  };
}
