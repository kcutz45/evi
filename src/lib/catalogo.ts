/**
 * catalogo.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas y filtros puros del catálogo: precio por unidad,
 *            aviso de caja cara, búsqueda y la presentación inicial
 *            según el tipo de producto.
 *
 * POR QUÉ EXISTE: Las pantallas solo pintan (EVI_SPEC §2.1). Estas
 *            reglas se prueban sin React ni Supabase.
 *
 * DEPENDE DE: types/catalogo.ts
 * USADO EN:   hooks/useNuevoProducto.ts, hooks/useProductos.ts,
 *             components/erp/productos/*
 * ---------------------------------------------------------------
 */
import {
  NOMBRE_TIPO_UNIDAD,
  TIPOS_UNIDAD,
  UNIDADES_DEL_TIPO,
  type Producto,
  type TipoProducto,
  type TipoProductoFila,
  type UnitRow,
} from '@/types/catalogo';

// Lo que trae el producto al empezar: la presentación más común.
export function presentacionInicial(tipo: TipoProducto | ''): { nombre: string; unidad: string } {
  if (tipo === 'peso') return { nombre: 'Libra', unidad: 'libra' };
  if (tipo === 'medicamento') return { nombre: 'Tableta', unidad: 'tableta' };
  if (tipo === 'servicio') return { nombre: 'Servicio', unidad: 'unidad' };
  return { nombre: 'Unidad', unidad: 'unidad' };
}

// Unidades que van con el tipo, agrupadas (Por cantidad, Por largo…) y
// en el orden de 15_unidades.sql: la más usada primero.
export function opcionesUnidad(unidades: UnitRow[], tipo: TipoProducto | '') {
  const permitidas = UNIDADES_DEL_TIPO[tipo || 'presentacion'];
  return unidades
    .filter((u) => permitidas.includes(u.kind))
    .sort((a, b) => TIPOS_UNIDAD.indexOf(a.kind) - TIPOS_UNIDAD.indexOf(b.kind) || a.sort_order - b.sort_order)
    .map((u) => ({ valor: u.code, texto: u.name, grupo: NOMBRE_TIPO_UNIDAD[u.kind] }));
}

export function nombreUnidad(unidades: UnitRow[], code: string): string {
  return unidades.find((u) => u.code === code)?.name ?? code;
}

// "unidad" → "unidades", "galón" → "galones", "onza líquida" → "onzas líquidas".
function pluralPalabra(p: string): string {
  // «24», «x12» o una palabra que ya viene en plural se quedan igual.
  if (!/[a-záéíóúñ]$/i.test(p) || /s$/i.test(p)) return p;
  if (/[aeiouáéó]$/i.test(p)) return `${p}s`;
  if (/ón$/i.test(p)) return `${p.slice(0, -2)}ones`;
  return `${p}es`;
}

// «Caja x12» → «Caja de 12»: así se guardó, pero no se muestra como código.
export const nombrePresentable = (nombre: string) => nombre.trim().replace(/\s+[x×]\s*(\d+)$/i, ' de $1');

export function enPlural(n: number, crudo: string): string {
  const nombre = nombrePresentable(crudo);
  if (n === 1) return nombre;
  // «caja de 24» → «cajas de 24»: lo que va después del «de» no cambia.
  const [cabeza = '', ...resto] = nombre.split(/(?= de )/i);
  return cabeza.split(' ').map(pluralPalabra).join(' ') + resto.join('');
}

export function precioPorUnidad(precio: number | null, factor: number): number | null {
  if (precio === null || factor <= 0) return null;
  return Math.round((precio / factor) * 100) / 100;
}

// Una caja que sale más cara por unidad que la unidad suelta casi
// siempre es un error de dedo. Devuelve el nombre de la presentación.
export function cajasMasCaras(filas: { nombre: string; factor: number; precio: number | null }[]): string[] {
  const suelta = filas.find((f) => f.factor === 1 && f.precio !== null);
  if (!suelta?.precio) return [];
  return filas
    .filter((f) => f.factor > 1 && f.precio !== null && (f.precio / f.factor) > suelta.precio!)
    .map((f) => f.nombre);
}

export function precioDesde(producto: Producto): number | null {
  const precios = producto.presentaciones.map((p) => p.precio).filter((p): p is number => p !== null);
  return precios.length ? Math.min(...precios) : null;
}

export const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export interface FiltroProductos {
  texto: string;
  tipo: TipoProductoFila | 'todos';
  archivados: boolean;
  // id de categoría ('' = todas).
  categoria: string;
}

// Busca por nombre, marca, SKU o código de barras (el lector escribe el código).
// permitidas: la categoría elegida y sus subcategorías (lib/categorias.ts).
export function filtrarProductos(productos: Producto[], filtro: FiltroProductos, permitidas?: Set<string>): Producto[] {
  const buscado = sinTildes(filtro.texto.trim());
  return productos.filter((p) => {
    if (p.archivado !== filtro.archivados) return false;
    if (filtro.tipo !== 'todos' && p.tipo !== filtro.tipo) return false;
    if (permitidas && !permitidas.has(p.categoriaId ?? '')) return false;
    if (!buscado) return true;
    const codigos = p.presentaciones.flatMap((x) => x.codigos).join(' ');
    return sinTildes(`${p.nombre} ${p.marca ?? ''} ${p.sku} ${codigos}`).includes(buscado);
  });
}
