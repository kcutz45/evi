/**
 * inventario.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras del inventario: armar la existencia por
 *            producto y decirla como la cuenta la tienda ("2 Caja + 3
 *            Bolsa"). El formulario de inventario inicial vive en
 *            lib/inventarioInicial.ts.
 *
 * POR QUÉ EXISTE: La base guarda todo en unidad base; en la tienda se
 *            cuenta y se compra por caja. Aquí se traduce en ambos
 *            sentidos, sin tocar la base ni la pantalla.
 *
 * USADO EN:   services/erp/inventarioService.ts, hooks/useInventario*.ts,
 *             components/erp/inventario/*
 * ---------------------------------------------------------------
 */
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { Existencia, LoteExistencia, LotRow, StockLevelRow, VariantCostRow } from '@/types/inventario';

export const AGOTADO = 'Agotado';

// Servicios no llevan existencia.
export const llevaExistencia = (p: Producto) => p.tipo !== 'servicio' && !p.archivado;

// internas: ids de las ubicaciones reales (Tienda, Bodega). Las virtuales
// (Proveedores, Ajuste…) también tienen filas, pero no son existencia.
export function armarExistencias(productos: Producto[], internas: Set<string>, niveles: StockLevelRow[],
  costos: VariantCostRow[], lotes: LotRow[]): Existencia[] {
  const costo = new Map(costos.map((c) => [c.variant_id, Number(c.avg_cost)]));
  const venceLote = new Map(lotes.map((l) => [l.id, l.expiry_date]));
  return productos.filter(llevaExistencia).map((producto) => {
    // Todos los sabores suman al producto; el costo es el promedio pesado por existencia.
    const ids = new Set([producto.variantId, ...producto.sabores.map((s) => s.id)]);
    const propias = niveles.filter((n) => ids.has(n.variant_id) && internas.has(n.location_id) && Number(n.quantity) > 0);
    const porUbicacion: Record<string, number> = {};
    const porSabor: Record<string, Record<string, number>> = {};
    propias.forEach((n) => {
      porUbicacion[n.location_id] = (porUbicacion[n.location_id] ?? 0) + Number(n.quantity);
      const sabor = (porSabor[n.variant_id] ??= {});
      sabor[n.location_id] = (sabor[n.location_id] ?? 0) + Number(n.quantity);
    });
    const total = propias.reduce((t, n) => t + Number(n.quantity), 0);
    const valorSabores = propias.reduce((t, n) => t + Number(n.quantity) * (costo.get(n.variant_id) ?? 0), 0);
    const unitario = total > 0 ? valorSabores / total : costo.get(producto.variantId) ?? 0;
    const fechas = propias.map((n) => (n.lot_id ? venceLote.get(n.lot_id) : null)).filter((f): f is string => Boolean(f)).sort();
    return {
      producto, total, porUbicacion, porSabor, costo: unitario, valor: Math.round(total * unitario * 100) / 100,
      bajo: producto.minimo > 0 && total < producto.minimo, vence: fechas[0] ?? null,
    };
  });
}

// La unidad base dicha como la conoce la tienda: "Bolsa", no "unidad".
export function nombreBase(producto: Producto): string {
  return producto.presentaciones.find((p) => p.factor === 1)?.nombre ?? producto.unidad;
}

// «caja de 12» → «caja», si el número es lo que trae. Con cajas de 12 y de 24 se deja, para no confundirlas.
function nombresCortos(pres: PresentacionProducto[]): string[] {
  const completos = pres.map((p) => nombrePresentable(p.nombre).toLowerCase());
  const cortos = pres.map((p, i) => (completos[i] ?? '').replace(new RegExp(`(\\s+de)?\\s+${p.factor}$`), ''));
  return cortos.map((c, i) => (cortos.filter((x) => x === c).length > 1 ? completos[i] ?? c : c));
}

// 51 unidades con caja de 24 → «2 cajas y 3 unidades». De la más grande a la más chica.
export function enPresentaciones(cantidad: number, producto: Producto): string {
  if (cantidad <= 0) return 'Sin existencia';
  const pres = [...producto.presentaciones].sort((a, b) => b.factor - a.factor);
  const nombres = nombresCortos(pres);
  let resto = cantidad;
  const partes: string[] = [];
  pres.forEach((p, i) => {
    const ultima = i === pres.length - 1;
    const n = ultima ? Math.round((resto / p.factor) * 1000) / 1000 : Math.floor(resto / p.factor);
    if (n > 0) partes.push(`${n.toLocaleString('en-US')} ${enPlural(n, nombres[i] ?? '')}`);
    resto -= n * p.factor;
  });
  const fin = partes.pop();
  if (!fin) return `${cantidad} ${enPlural(cantidad, producto.unidad)}`;
  return partes.length > 0 ? `${partes.join(', ')} y ${fin}` : fin;
}

export interface TextoExistencia {
  // El total en la unidad chica: «39 botellas».
  principal: string;
  // Lo mismo en presentaciones: «3 cajas y 3 botellas»; null si no agrega nada.
  equivalencia: string | null;
}

export function textoExistencia(total: number, producto: Producto): TextoExistencia {
  const principal = `${total.toLocaleString('en-US')} ${enPlural(total, nombreBase(producto).toLowerCase())}`;
  const hayMayores = total > 0 && producto.presentaciones.some((p) => p.factor > 1 && p.factor <= total);
  const equivalencia = hayMayores ? enPresentaciones(total, producto) : null;
  return { principal, equivalencia: equivalencia === principal ? null : equivalencia };
}

// "1 Caja (15 bolsas)": en la tienda se cuenta por la unidad chica.
export function conBase(cantidad: number, producto: Producto): string {
  const texto = enPresentaciones(cantidad, producto);
  const suelto = `${cantidad} ${enPlural(cantidad, nombreBase(producto).toLowerCase())}`;
  return cantidad <= 0 || texto === suelto ? texto : `${texto} (${suelto})`;
}

// Lotes con existencia en ubicaciones reales, el que vence primero arriba.
export function lotesConExistencia(internas: Set<string>, niveles: StockLevelRow[], lotes: LotRow[]): LoteExistencia[] {
  const porId = new Map(lotes.map((l) => [l.id, l]));
  return niveles
    .filter((n) => n.lot_id && internas.has(n.location_id) && Number(n.quantity) > 0)
    .map((n) => {
      const l = porId.get(n.lot_id ?? '');
      return { id: n.lot_id ?? '', variantId: n.variant_id, ubicacionId: n.location_id, codigo: l?.code ?? '?',
        vence: l?.expiry_date ?? null, cantidad: Number(n.quantity), bloqueado: l?.blocked ?? false };
    })
    .sort((a, b) => (a.vence ?? '9999').localeCompare(b.vence ?? '9999'));
}

// Para la lista de Productos: su existencia, «Agotado» o null (servicio, archivado o sin cargar).
export function textoHay(p: Producto, existencias: Map<string, number> | null): TextoExistencia | null {
  if (!existencias || !llevaExistencia(p)) return null;
  const total = existencias.get(p.id) ?? 0;
  return total > 0 ? textoExistencia(total, p) : { principal: AGOTADO, equivalencia: null };
}

// Inventario inicial: los productos que llevan existencia, todavía no tienen y no están en la lista.
export function sinExistencia(productos: Producto[], existencias: Existencia[], enLista: Set<string>): Producto[] {
  const conAlgo = new Set(existencias.filter((e) => e.total > 0).map((e) => e.producto.id));
  return productos.filter((p) => llevaExistencia(p) && !conAlgo.has(p.id) && !enLista.has(p.id));
}
