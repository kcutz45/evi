/**
 * useImportarProductos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lleva la subida masiva: leer el archivo, revisarlo, crear los
 *            productos y reintentar los que fallaron.
 *
 * POR QUÉ EXISTE: Se crean uno por uno con la misma función de «Nuevo
 *            producto»: si se corta el internet, lo creado queda y lo demás
 *            se reintenta con su misma clave, sin duplicar.
 *
 * DEPENDE DE: lib/excel/leerTabla.ts, lib/importarProductos.ts,
 *             services/erp/productoService.ts, categoriaService.ts
 * USADO EN:   app/(erp)/productos/importar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { leerTabla } from '@/lib/excel/leerTabla';
import { leerProductos, listas, llaveCategoria, type FilaImportada } from '@/lib/importarProductos';
import { guardarCategoria, listarCategorias } from '@/services/erp/categoriaService';
import { crearProducto, listarProductos, listarUnidades } from '@/services/erp/productoService';

export type FaseImportar = 'elegir' | 'leyendo' | 'revisar' | 'subiendo' | 'listo';
export interface FallaFila { numero: number; nombre: string; aviso: string }
interface Avance { hechos: number; total: number }

/** Varias a la vez para no esperar una por una, sin saturar la base. */
const A_LA_VEZ = 4;
const textoError = (err: unknown) => (err instanceof Error ? err.message : 'No fue posible crear el producto.');

async function cargarCategorias(companyId: string): Promise<Map<string, string>> {
  const todas = await listarCategorias(companyId);
  return new Map(todas.filter((c) => !c.archivada).map((c) => [llaveCategoria(c.nombre), c.id]));
}

async function crearFaltantes(companyId: string, filas: FilaImportada[], ids: Map<string, string>): Promise<void> {
  for (const { categoria } of filas) {
    const llave = llaveCategoria(categoria);
    if (llave && !ids.has(llave)) ids.set(llave, await guardarCategoria(companyId, { nombre: categoria }));
  }
}

// Cada trabajador toma la siguiente fila hasta que no queden.
async function repartir(filas: FilaImportada[], trabajo: (f: FilaImportada) => Promise<void>): Promise<void> {
  const cola = [...filas];
  const trabajador = async () => { for (let f = cola.shift(); f; f = cola.shift()) await trabajo(f); };
  await Promise.all(Array.from({ length: A_LA_VEZ }, trabajador));
}

// Cerrar a media subida deja productos sin crear: el navegador pregunta antes.
function useAvisoAlSalir(activo: boolean) {
  useEffect(() => {
    if (!activo) return undefined;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [activo]);
}

// Lee el archivo y lo compara con lo que ya tiene la empresa.
async function prepararArchivo(companyId: string, file: File, conPrecios: boolean) {
  const [tabla, unidades, existentes, ids] = await Promise.all([leerTabla(file), listarUnidades(), listarProductos(companyId), cargarCategorias(companyId)]);
  const filas = leerProductos(tabla, { unidades, existentes, conPrecios, nuevaClave: () => crypto.randomUUID() });
  // Al revés, para que quede el nombre como se escribió la primera vez.
  const faltan = new Map([...listas(filas)].reverse().map((f) => [llaveCategoria(f.categoria), f.categoria] as const));
  return { filas, ids, categoriasNuevas: [...faltan].filter(([k]) => k && !ids.has(k)).map(([, nombre]) => nombre) };
}

// Crea todas y devuelve las que fallaron, con su motivo.
async function crearTodas(companyId: string, filas: FilaImportada[], ids: Map<string, string>, alTerminarUna: (creado: boolean) => void): Promise<FallaFila[]> {
  const malas: FallaFila[] = [];
  await repartir(filas, async (f) => {
    try {
      await crearProducto(companyId, f.clave, { ...f.producto, categoriaId: ids.get(llaveCategoria(f.categoria)) });
      alTerminarUna(true);
    } catch (err) {
      malas.push({ numero: f.numero, nombre: f.nombre, aviso: textoError(err) });
      alTerminarUna(false);
    }
  });
  return malas.sort((a, b) => a.numero - b.numero);
}

const INICIO = { fase: 'elegir' as FaseImportar, archivo: '', filas: [] as FilaImportada[], categoriasNuevas: [] as string[], error: null as string | null, creados: 0, fallas: [] as FallaFila[] };

export function useImportarProductos(companyId: string, conPrecios: boolean) {
  const [e, setE] = useState(INICIO);
  const [avance, setAvance] = useState<Avance>({ hechos: 0, total: 0 });
  const categorias = useRef(new Map<string, string>());
  const poner = (cambio: Partial<typeof INICIO>) => setE((a) => ({ ...a, ...cambio }));
  useAvisoAlSalir(e.fase === 'subiendo');

  const elegir = async (file: File) => {
    poner({ fase: 'leyendo', error: null });
    try {
      const { filas, ids, categoriasNuevas } = await prepararArchivo(companyId, file, conPrecios);
      categorias.current = ids;
      poner({ fase: 'revisar', filas, categoriasNuevas, archivo: file.name });
    } catch (err) {
      poner({ fase: 'elegir', error: textoError(err) });
    }
  };

  const subir = async (porSubir: FilaImportada[]) => {
    poner({ fase: 'subiendo', error: null });
    setAvance({ hechos: 0, total: porSubir.length });
    try {
      await crearFaltantes(companyId, porSubir, categorias.current);
    } catch (err) {
      poner({ fase: e.fase, error: textoError(err) });
      return;
    }
    const fallas = await crearTodas(companyId, porSubir, categorias.current, (creado) => {
      setAvance((a) => ({ ...a, hechos: a.hechos + 1 }));
      if (creado) setE((a) => ({ ...a, creados: a.creados + 1 }));
    });
    poner({ fase: 'listo', fallas });
  };

  const reintentar = () => { const malas = new Set(e.fallas.map((f) => f.numero)); return subir(e.filas.filter((f) => malas.has(f.numero))); };
  return { ...e, avance, elegir, subir: () => subir(listas(e.filas)), reintentar, reiniciar: () => setE(INICIO) };
}
export type Importacion = ReturnType<typeof useImportarProductos>;
