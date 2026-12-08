/**
 * entradaVenta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que el cajero escribe en /vender, sin React: qué hacer
 *            con el Enter del buscador (código leído, un producto, varios
 *            o nada) y cómo leer «cuántas» escrito como en papel: «3d» =
 *            3 docenas, «5u» = 5 unidades, «2f» = 2 fardos, «d» = 1 docena,
 *            «7» = 7 de la presentación marcada.
 *
 * POR QUÉ EXISTE: En la tienda el pedido se anota «Barbacoa 3 docenas».
 *            La letra elige la presentación por su inicial («md» = Media
 *            Docena), así no hay modos escondidos ni teclas especiales, y
 *            en pantalla táctil lo mismo se hace con botones.
 *
 * DEPENDE DE: lib/madreSchemas.ts
 * USADO EN:   hooks/useVender.ts, components/erp/vender/HojaProducto.tsx
 * ---------------------------------------------------------------
 */
import { MAX_CANTIDAD_SUFIJO } from '@/lib/constants';
import type { BusquedaMadre, Presentacion, ProductoMadre } from '@/lib/madreSchemas';

export type Enter =
  | { tipo: 'aviso'; texto: string }
  | { tipo: 'sumar'; producto: ProductoMadre; varianteId: string; presentacionId: string; codigo: string | null }
  | { tipo: 'abrir'; producto: ProductoMadre; varianteId: string | null; presentacionId: string | null; codigo: string | null }
  | { tipo: 'lista' };

// «5 coca», «5x coca» o «coca 5» → cantidad 5, consulta «coca». «Agua 500» es el tamaño, no 500.
// Códigos de barras («7406234...»), decimales («2.5») y pesos («14g», «q1») quedan intactos.
export function extraerCantidad(texto: string): { cantidad: number; consulta: string } {
  const limpio = texto.trim();
  const pref = /^(\d{1,4})\s*([x×*])?\s+(\S.*)$/i.exec(limpio);
  if (pref) {
    const cantidad = Number(pref[1]);
    const tienePor = Boolean(pref[2]);
    const consulta = (pref[3] ?? '').trim();
    const valida = tienePor || /[a-záéíóúñ]/i.test(consulta);
    if (Number.isInteger(cantidad) && cantidad >= 1 && consulta.length >= 2 && valida) return { cantidad, consulta };
  }
  const suf = /^(\S.*?\S)\s+([x×*])?\s*(\d{1,3})$/i.exec(limpio);
  if (suf) {
    const consulta = (suf[1] ?? '').trim();
    const cantidad = Number(suf[3]);
    const tope = suf[2] ? Infinity : MAX_CANTIDAD_SUFIJO;
    if (Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= tope && consulta.length >= 2 && /[a-záéíóúñ]/i.test(consulta)) {
      return { cantidad, consulta };
    }
  }
  return { cantidad: 1, consulta: limpio };
}

// Un producto con 1 solo sabor y 1 sola presentación se suma directo sin preguntar.
export function esProductoSimple(p: ProductoMadre): { varianteId: string; presentacionId: string } | null {
  if (p.variantes.length !== 1 || p.presentaciones.length !== 1) return null;
  const v = p.variantes[0];
  const pres = p.presentaciones[0];
  return v && pres ? { varianteId: v.id, presentacionId: pres.id } : null;
}

// Qué hacer con Enter en el buscador: código exacto o producto simple suman +1
// directo al ticket; producto con varios sabores/presentaciones abre la ventana.
export function queHacerConEnter(r: BusquedaMadre, q: string): Enter {
  if (r.noVendible) return { tipo: 'aviso', texto: `El código ${q} existe, pero ese producto no se vende en caja.` };
  const primero = r.productos[0];
  if (!primero) return { tipo: 'aviso', texto: `No encontramos «${q}».` };
  if (r.codigo) {
    const varianteId = r.codigo.varianteId ?? (primero.variantes.length === 1 ? primero.variantes[0]?.id ?? null : null);
    const presId = r.codigo.presentacionId ?? (primero.presentaciones.length === 1 ? primero.presentaciones[0]?.id ?? null : null);
    if (varianteId && presId) {
      return { tipo: 'sumar', producto: primero, varianteId, presentacionId: presId, codigo: q };
    }
    return { tipo: 'abrir', producto: primero, varianteId: r.codigo.varianteId, presentacionId: r.codigo.presentacionId, codigo: q };
  }
  if (r.productos.length === 1) {
    const simple = esProductoSimple(primero);
    if (simple) return { tipo: 'sumar', producto: primero, ...simple, codigo: null };
    return { tipo: 'abrir', producto: primero, varianteId: saborQueCoincide(primero, q), presentacionId: null, codigo: null };
  }
  return { tipo: 'lista' };
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const iniciales = (nombre: string) => sinTildes(nombre).split(/\s+/).map((w) => w[0] ?? '').join('');

// «md» → Media Docena (iniciales); si no, la primera cuyo nombre empiece con esas letras.
export function presentacionPorLetras(p: ProductoMadre, letras: string): Presentacion | undefined {
  const l = sinTildes(letras);
  return p.presentaciones.find((x) => iniciales(x.nombre) === l) ?? p.presentaciones.find((x) => sinTildes(x.nombre).startsWith(l));
}

export type Cantidad = { cantidad: number; presentacionId: string | null } | { error: string } | null;

// null = campo vacío. presentacionId null = la presentación marcada en la ventana.
export function leerCantidad(p: ProductoMadre, texto: string): Cantidad {
  const t = texto.trim();
  if (!t) return null;
  const m = /^(\d{0,4})\s*([a-záéíóúñ]*)$/i.exec(t);
  if (!m || (!m[1] && !m[2])) return { error: `«${t}» no se entiende. Escribí 3d, 5u o solo el número.` };
  const cantidad = m[1] ? Number(m[1]) : 1;
  if (!m[2]) return { cantidad, presentacionId: null };
  const pres = presentacionPorLetras(p, m[2]);
  if (!pres) return { error: `«${m[2]}» no es una presentación de ${p.nombre}.` };
  return { cantidad, presentacionId: pres.id };
}

// El sabor que nombra lo escrito («tortrix barbacoa» → Barbacoa, «golosina té» → Té).
export function saborQueCoincide(p: ProductoMadre, q: string): string | null {
  if (p.variantes.length <= 1) return null;
  const palabras = sinTildes(q).split(/\s+/).filter((w) => w.length >= 2);
  const v = p.variantes.find((x) => {
    const nombre = sinTildes(x.nombre);
    return palabras.some((w) => nombre === w || (w.length >= 3 && nombre.includes(w)));
  });
  return v?.id ?? null;
}

export interface Renglones { pedidos: { varianteId: string; presentacionId: string; cantidad: number }[]; error: string | null }

// Los renglones de la ventana. Todo vacío + Enter = 1 de la presentación marcada del primer sabor
// (leer un código y dar Enter vende uno, como antes).
export function armarPedidos(p: ProductoMadre, textos: Record<string, string>, marcada: string, primero: string): Renglones {
  const pedidos: Renglones['pedidos'] = [];
  for (const v of p.variantes) {
    const c = leerCantidad(p, textos[v.id] ?? '');
    if (c && 'error' in c) return { pedidos: [], error: `${v.nombre}: ${c.error}` };
    if (c && c.cantidad > 0) pedidos.push({ varianteId: v.id, presentacionId: c.presentacionId ?? marcada, cantidad: c.cantidad });
  }
  if (pedidos.length === 0 && Object.values(textos).every((t) => !t.trim())) pedidos.push({ varianteId: primero, presentacionId: marcada, cantidad: 1 });
  return { pedidos, error: pedidos.length ? null : 'Escribí cuántas querés agregar.' };
}
