/**
 * revisionMovimiento.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Revisar todas las líneas de un ajuste, merma o traslado
 *            (qué le falta a cada una, cuánto vale) y armar el resumen
 *            de antes y después de cada producto.
 *
 * POR QUÉ EXISTE: Antes de guardar hay que ver lo que va a pasar:
 *            "Tienda: 15 → 13". Si se ajusta por conteo, aquí se pasa lo
 *            contado a diferencia, que es lo que guarda la base.
 *
 * DEPENDE DE: lib/movimientoInventario.ts, lib/conteoInventario.ts
 * USADO EN:   hooks/useMovimientoInventario.ts,
 *             components/erp/inventario/movimiento/PasoRevisar.tsx
 * ---------------------------------------------------------------
 */
import { faltaConteo, resolverConteo } from '@/lib/conteoInventario';
import { cantidadBase, faltaEnMovimiento, saleDeOrigen, valorLinea } from '@/lib/movimientoInventario';
import { hayDeSabor, nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { DatosInventario, LineaMovimiento, ModoAjuste, TipoMovimiento } from '@/types/inventario';

export interface ContextoRevision {
  datos: DatosInventario;
  tipo: TipoMovimiento;
  modo: ModoAjuste;
  origen: string;
  destino: string;
}

const redondear = (n: number, d = 1000) => Math.round(n * d) / d;
const hayEn = (c: ContextoRevision, l: LineaMovimiento, ubicacion: string) =>
  hayDeSabor(c.datos.existencias.find((e) => e.producto.id === l.productoId), l.varianteId, ubicacion);
const costoDe = (c: ContextoRevision, productoId: string) => c.datos.existencias.find((e) => e.producto.id === productoId)?.costo ?? 0;

// efectivas: las líneas como las guarda la base (el conteo ya es diferencia).
export function revisarMovimiento(lineas: LineaMovimiento[], c: ContextoRevision) {
  const porId = new Map(c.datos.productos.map((p) => [p.id, p]));
  const nombreOrigen = c.datos.ubicaciones.find((u) => u.id === c.origen)?.nombre ?? 'esa ubicación';
  const porConteo = c.tipo === 'ajuste' && c.modo === 'conteo';
  const faltas = new Map<string, string | null>();
  const efectivas = lineas.map((l) => {
    const p = porId.get(l.productoId);
    const hay = hayEn(c, l, c.origen);
    const previa = p && porConteo ? faltaConteo(l, p, hay) : null;
    const efectiva = p && porConteo ? resolverConteo(l, p, hay) : l;
    const existencia = c.datos.existencias.find((e) => e.producto.id === l.productoId);
    faltas.set(l.clave, previa ?? faltaEnMovimiento(efectiva, p, { tipo: c.tipo, origen: c.origen, nombreOrigen, existencia, lotes: c.datos.lotes }));
    return efectiva;
  });
  const valor = efectivas.reduce((t, l) => t + valorLinea(c.tipo, l, porId.get(l.productoId), costoDe(c, l.productoId)), 0);
  return { efectivas, faltas, valor: redondear(valor, 100), listas: lineas.length > 0 && [...faltas.values()].every((f) => f === null) };
}

export interface FilaResumen {
  clave: string;
  // Con el sabor, si el producto tiene varios.
  nombre: string;
  producto: Producto;
  antes: number;
  despues: number;
  // Con signo: −2 sale, +3 entra (en unidad base).
  cambio: number;
  // Solo en traslados.
  destinoAntes: number | null;
  destinoDespues: number | null;
  lote: string | null;
  valor: number;
}

function filaResumen(l: LineaMovimiento, p: Producto, c: ContextoRevision): FilaResumen {
  const base = cantidadBase(l, p) ?? 0;
  const cambio = saleDeOrigen(c.tipo, l) ? -base : base;
  const antes = hayEn(c, l, c.origen);
  const traslado = c.tipo === 'traslado';
  const destinoAntes = traslado ? hayEn(c, l, c.destino) : null;
  const lote = l.loteId ? c.datos.lotes.find((x) => x.id === l.loteId)?.codigo ?? null : l.lote.trim() || null;
  return {
    clave: l.clave, producto: p, nombre: nombreConSabor(p, l.varianteId), antes, despues: redondear(antes + cambio), cambio, lote,
    destinoAntes, destinoDespues: destinoAntes === null ? null : redondear(destinoAntes + base),
    valor: valorLinea(c.tipo, l, p, costoDe(c, p.id)),
  };
}

export function resumenMovimiento(efectivas: LineaMovimiento[], c: ContextoRevision): FilaResumen[] {
  const porId = new Map(c.datos.productos.map((p) => [p.id, p]));
  return efectivas.flatMap((l) => {
    const p = porId.get(l.productoId);
    return p ? [filaResumen(l, p, c)] : [];
  });
}
