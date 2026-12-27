/**
 * categorias.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de categorías: armar el árbol de dos niveles,
 *            la elección en dos pasos (categoría → subcategoría), qué ids
 *            entran al filtrar por una categoría y las sugeridas según
 *            el giro del negocio.
 *
 * POR QUÉ EXISTE: Las pantallas solo pintan (EVI_SPEC §2.1). Las
 *            sugeridas evitan que una tienda nueva empiece en blanco.
 *
 * DEPENDE DE: types/categorias.ts, types/erp.ts
 * USADO EN:   hooks/useCategorias.ts, hooks/useProductos.ts,
 *             components/erp/categorias/*, components/erp/productos/*
 * ---------------------------------------------------------------
 */
import type { Categoria, RamaCategoria } from '@/types/categorias';
import type { Rubro } from '@/types/erp';

const porNombre = (a: Categoria, b: Categoria) => a.nombre.localeCompare(b.nombre, 'es');

// Activas: raíces activas con sus hijas activas. Archivadas: cada hija
// archivada bajo su raíz (aunque la raíz siga activa, para ubicarla).
export function armarArbol(categorias: Categoria[], archivadas: boolean): RamaCategoria[] {
  const raices = categorias.filter((c) => c.padreId === null).sort(porNombre);
  return raices
    .map((categoria) => ({
      categoria,
      hijas: categorias.filter((h) => h.padreId === categoria.id && h.archivada === archivadas).sort(porNombre),
    }))
    .filter((r) => (archivadas ? r.categoria.archivada || r.hijas.length > 0 : !r.categoria.archivada));
}

export function nombreCategoria(categorias: Categoria[], id: string | null): string | null {
  const c = categorias.find((x) => x.id === id);
  if (!c) return null;
  const padre = categorias.find((x) => x.id === c.padreId);
  return padre ? `${padre.nombre} › ${c.nombre}` : c.nombre;
}

// Para elegir en dos pasos: primero la categoría, luego su subcategoría.
export function raicesActivas(categorias: Categoria[]): Categoria[] {
  return categorias.filter((c) => c.padreId === null && !c.archivada).sort(porNombre);
}

export function hijasActivas(categorias: Categoria[], padreId: string): Categoria[] {
  return categorias.filter((c) => c.padreId === padreId && !c.archivada).sort(porNombre);
}

// Un id elegido ("Gaseosas") se parte en { raiz: Bebidas, sub: Gaseosas }.
export function partirCategoria(categorias: Categoria[], id: string | null): { raiz: string; sub: string } {
  const c = categorias.find((x) => x.id === id);
  if (!c) return { raiz: '', sub: '' };
  return c.padreId ? { raiz: c.padreId, sub: c.id } : { raiz: c.id, sub: '' };
}

// Filtrar por "Bebidas" también muestra lo que está en "Gaseosas".
export function idsConHijas(categorias: Categoria[], id: string): Set<string> {
  return new Set([id, ...categorias.filter((c) => c.padreId === id).map((c) => c.id)]);
}

export const SUGERIDAS: Record<Rubro, string[]> = {
  abarroteria: ['Abarrotes', 'Bebidas', 'Boquitas y dulces', 'Lácteos y huevos', 'Limpieza', 'Higiene personal', 'Embutidos', 'Pan y galletas'],
  granos: ['Frijol', 'Maíz', 'Arroz', 'Azúcar', 'Harinas', 'Especias', 'Concentrados'],
  calzado: ['Dama', 'Caballero', 'Niño', 'Deportivo', 'Sandalias', 'Accesorios'],
  farmacia: ['Analgésicos', 'Antibióticos', 'Vitaminas', 'Cuidado personal', 'Bebé', 'Material de curación'],
  otro: ['General', 'Servicios'],
};

// Las del giro que todavía no existen (sin importar mayúsculas).
export function sugeridasFaltantes(rubro: Rubro, categorias: Categoria[]): string[] {
  const hay = new Set(categorias.filter((c) => c.padreId === null).map((c) => c.nombre.toLowerCase()));
  return SUGERIDAS[rubro].filter((n) => !hay.has(n.toLowerCase()));
}

// ------------------------------------------------- agrupar por categoría
export interface GrupoCategoria<T> {
  id: string;
  nombre: string;
  total: number;
  // nombre null = los que están en la categoría, sin subcategoría.
  subgrupos: { id: string; nombre: string | null; items: T[] }[];
}

const SIN = 'sin-categoria';
const ordenSub = (a: { nombre: string | null }, b: { nombre: string | null }) =>
  (a.nombre === null ? -1 : b.nombre === null ? 1 : a.nombre.localeCompare(b.nombre, 'es'));
const ordenGrupo = (a: { id: string; nombre: string }, b: { id: string; nombre: string }) =>
  (a.id === SIN ? 1 : b.id === SIN ? -1 : a.nombre.localeCompare(b.nombre, 'es'));

// Bebidas → (Gaseosas, Jugos…); lo que no tiene categoría va al final.
export function agruparPorCategoria<T>(items: T[], categoriaDe: (t: T) => string | null, categorias: Categoria[]): GrupoCategoria<T>[] {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const grupos = new Map<string, Map<string, T[]>>();
  items.forEach((t) => {
    const c = porId.get(categoriaDe(t) ?? '');
    const raiz = c ? c.padreId ?? c.id : SIN;
    const sub = c?.padreId ? c.id : '';
    const grupo = grupos.get(raiz) ?? new Map<string, T[]>();
    grupo.set(sub, [...(grupo.get(sub) ?? []), t]);
    grupos.set(raiz, grupo);
  });
  return [...grupos.entries()].map(([raiz, subs]) => ({
    id: raiz,
    nombre: porId.get(raiz)?.nombre ?? 'Sin categoría',
    total: [...subs.values()].reduce((n, x) => n + x.length, 0),
    subgrupos: [...subs.entries()].map(([sub, lista]) => ({ id: sub || raiz, nombre: sub ? porId.get(sub)?.nombre ?? null : null, items: lista })).sort(ordenSub),
  })).sort(ordenGrupo);
}
