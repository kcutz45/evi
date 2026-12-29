/**
 * productoSchema.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de cada paso de "Nuevo producto" y la conversión
 *            del formulario (todo texto) al NuevoProducto que va a la RPC.
 *
 * POR QUÉ EXISTE: El asistente valida paso por paso (no deja seguir con
 *            un error) y el servidor vuelve a validar. Aquí viven los
 *            mensajes en voseo, una sola vez.
 *
 * DEPENDE DE: zod, lib/formatCurrency.ts, types/catalogo.ts
 * USADO EN:   hooks/useNuevoProducto.ts
 * ---------------------------------------------------------------
 */
import { z } from 'zod';
import { AVISO_COMA, comaMalPuesta, leerCosto, leerMonto } from './formatCurrency';
import { TIPOS_PRODUCTO, type NuevoProducto, type TipoProducto } from '@/types/catalogo';

export interface FormaProducto {
  tipo: TipoProducto | '';
  nombre: string;
  marca: string;
  // id de categories; '' = sin categoría.
  categoria: string;
  unidad: string;
  sku: string;
  minimo: string;
  vence: boolean;
  principioActivo: string;
  concentracion: string;
  forma: string;
  laboratorio: string;
  registro: string;
  receta: boolean;
}

export const FORMA_INICIAL: FormaProducto = {
  tipo: '', nombre: '', marca: '', categoria: '', unidad: 'unidad', sku: '', minimo: '', vence: false,
  principioActivo: '', concentracion: '', forma: '', laboratorio: '', registro: '', receta: false,
};

export interface FilaPresentacion {
  clave: string;
  nombre: string;
  factor: string;
  codigo: string;
  precio: string;
  // Costo estimado de esta presentación (opcional; 45_variantes_y_costo_estimado.sql).
  costo: string;
  // true: lo calculó la app a partir de otra presentación (lib/costoPresentaciones.ts).
  costoCalculado?: boolean;
}

export type Errores = Record<string, string>;

const numero = (texto: string) => {
  if (comaMalPuesta(texto)) return NaN;
  const n = Number(texto.replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : NaN;
};

const queEsSchema = z.object({
  tipo: z.enum(TIPOS_PRODUCTO, { errorMap: () => ({ message: 'Seleccione cómo se vende.' }) }),
  nombre: z.string().trim().min(2, 'Ingrese el nombre.').max(120, 'Máximo 120 letras.'),
  unidad: z.string().min(1, 'Seleccione la unidad.'),
  sku: z.string().trim().max(40, 'Máximo 40 letras.').regex(/^[A-Za-z0-9-]*$/, 'Solo letras, números y guion.'),
  minimo: z.string().refine((t) => t.trim() === '' || numero(t) >= 0, 'Ingrese un número (0 o más).'),
});

const filaSchema = z.object({
  nombre: z.string().trim().min(1, 'Nombre de la presentación.').max(40, 'Máximo 40 letras.'),
  factor: z.string().refine((t) => numero(t) > 0, 'Unidades que contiene, mayor que 0.'),
  codigo: z.string().trim().refine((t) => t === '' || /^[A-Za-z0-9-]{4,64}$/.test(t), 'Código de 4 a 64 letras o números.'),
});

function erroresDe(resultado: z.SafeParseReturnType<unknown, unknown>, prefijo = ''): Errores {
  if (resultado.success) return {};
  const salida: Errores = {};
  resultado.error.issues.forEach((i) => {
    const campo = `${prefijo}${String(i.path[0])}`;
    salida[campo] ??= i.message;
  });
  return salida;
}

export function erroresQueEs(forma: FormaProducto): Errores {
  return erroresDe(queEsSchema.safeParse(forma));
}

// El mismo código en dos presentaciones del producto también es error.
export function erroresPresentaciones(filas: FilaPresentacion[]): Errores {
  const salida: Errores = {};
  const vistos = new Set<string>();
  const nombres = new Set<string>();
  filas.forEach((f) => {
    Object.assign(salida, erroresDe(filaSchema.safeParse(f), `${f.clave}.`));
    const codigo = f.codigo.trim().toUpperCase();
    if (codigo && vistos.has(codigo)) salida[`${f.clave}.codigo`] = 'Ese código ya está en otra presentación.';
    if (codigo) vistos.add(codigo);
    const nombre = f.nombre.trim().toLowerCase();
    if (nombre && nombres.has(nombre)) salida[`${f.clave}.nombre`] = 'Ya hay una presentación con ese nombre.';
    nombres.add(nombre);
  });
  if (filas.length === 0) salida.filas = 'Agregue al menos una presentación.';
  return salida;
}

export function erroresPrecios(filas: FilaPresentacion[]): Errores {
  const salida: Errores = {};
  filas.forEach((f) => {
    if (f.costo.trim() && comaMalPuesta(f.costo)) salida[`${f.clave}.costo`] = AVISO_COMA;
    else if (f.costo.trim() && leerCosto(f.costo) === null) salida[`${f.clave}.costo`] = 'Ingrese un costo como 8.50.';
    if (!f.precio.trim()) return;
    if (comaMalPuesta(f.precio)) salida[`${f.clave}.precio`] = AVISO_COMA;
    else if ((leerMonto(f.precio) ?? 0) <= 0) salida[`${f.clave}.precio`] = 'Ingrese un precio mayor a Q0.00.';
  });
  return salida;
}

/** Costo estimado por unidad base: sale del costo escrito, no de los calculados (caja Q70 ÷ 12). */
export function costoEstimadoDe(filas: FilaPresentacion[]): number | null {
  const conCosto = filas
    .filter((f) => !f.costoCalculado)
    .map((f) => ({ factor: numero(f.factor), costo: leerCosto(f.costo) }))
    .filter((f): f is { factor: number; costo: number } => f.costo !== null && f.costo > 0 && f.factor > 0)
    .sort((a, b) => b.factor - a.factor);
  const [mayor] = conCosto;
  return mayor ? Math.round((mayor.costo / mayor.factor) * 10000) / 10000 : null;
}

const opcional = (t: string) => (t.trim() === '' ? undefined : t.trim());

function farmaciaDe(forma: FormaProducto): NuevoProducto['farmacia'] {
  if (forma.tipo !== 'medicamento') return undefined;
  return {
    principioActivo: opcional(forma.principioActivo),
    concentracion: opcional(forma.concentracion),
    forma: opcional(forma.forma),
    laboratorio: opcional(forma.laboratorio),
    registroSanitario: opcional(forma.registro),
    receta: forma.receta,
  };
}

export function aNuevoProducto(forma: FormaProducto, filas: FilaPresentacion[], conPrecios: boolean): NuevoProducto {
  return {
    tipo: forma.tipo as TipoProducto,
    nombre: forma.nombre.trim(),
    marca: opcional(forma.marca),
    categoriaId: opcional(forma.categoria),
    unidad: forma.unidad,
    sku: opcional(forma.sku)?.toUpperCase(),
    minimo: forma.minimo.trim() === '' ? 0 : numero(forma.minimo),
    controlaVencimiento: forma.tipo === 'servicio' ? false : forma.tipo === 'medicamento' || forma.vence,
    farmacia: farmaciaDe(forma),
    presentaciones: filas.map((f) => ({
      nombre: f.nombre.trim(),
      factor: numero(f.factor),
      codigo: opcional(f.codigo),
      precio: conPrecios ? (leerMonto(f.precio) ?? undefined) : undefined,
    })),
  };
}
