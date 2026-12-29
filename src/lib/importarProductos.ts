/**
 * importarProductos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pasa las filas del Excel a productos listos para crear y dice,
 *            fila por fila, qué hay que corregir.
 *
 * POR QUÉ EXISTE: Usa las mismas reglas que «Nuevo producto»
 *            (productoSchema.ts): lo que no se acepta a mano tampoco se
 *            acepta desde el archivo.
 *
 * DEPENDE DE: lib/productoSchema.ts, lib/catalogo.ts
 * USADO EN:   hooks/useImportarProductos.ts, components/erp/productos/importar/*
 * ---------------------------------------------------------------
 */
import type { NuevoProducto, Producto, TipoProducto, UnitRow } from '@/types/catalogo';
import { sinTildes } from './catalogo';
import type { Tabla } from './excel/leerTabla';
import { aNuevoProducto, erroresPrecios, erroresPresentaciones, erroresQueEs, FORMA_INICIAL, type Errores, type FilaPresentacion, type FormaProducto } from './productoSchema';

/** Tope por archivo: más filas harían esperar varios minutos sin poder cerrar. */
export const MAX_FILAS_ARCHIVO = 1000;
const FILAS_PARA_TITULOS = 10;
const MAX_LETRAS_CATEGORIA = 60;

export const COLUMNAS = [
  { id: 'nombre', titulo: 'Nombre', ayuda: 'Obligatorio.', alias: ['producto', 'descripcion', 'nombredelproducto', 'articulo'] },
  { id: 'precio', titulo: 'Precio de venta', ayuda: 'El de una unidad. Ejemplo: 18.50.', alias: ['precio', 'preciopublico', 'preciounitario', 'pventa'] },
  { id: 'codigo', titulo: 'Código de barras', ayuda: 'El del empaque, si tiene.', alias: ['codigobarras', 'codigodebarra', 'barras', 'ean', 'upc'] },
  { id: 'categoria', titulo: 'Categoría', ayuda: 'Si no existe, se crea.', alias: ['rubro', 'familia', 'linea'] },
  { id: 'marca', titulo: 'Marca', ayuda: '', alias: [] },
  { id: 'unidad', titulo: 'Se vende por', ayuda: 'Unidad, Libra, Litro. Vacío es Unidad.', alias: ['unidad', 'unidaddemedida', 'medida'] },
  { id: 'sku', titulo: 'Código interno', ayuda: 'Vacío: se asigna solo.', alias: ['sku', 'codigo', 'referencia'] },
  { id: 'minimo', titulo: 'Existencia mínima', ayuda: 'Existencia mínima para el aviso.', alias: ['minimo', 'stockminimo'] },
  { id: 'vence', titulo: 'Controla vencimiento', ayuda: 'Sí o No.', alias: ['vence', 'vencimiento'] },
  { id: 'presNombre', titulo: 'También se vende por', ayuda: 'Fardo, Caja, Quintal.', alias: ['presentacion', 'empaque'] },
  { id: 'presTrae', titulo: 'Trae', ayuda: 'Unidades que contiene el fardo o la caja.', alias: ['factor', 'contenido', 'unidadesporcaja'] },
  { id: 'presPrecio', titulo: 'Precio de esa presentación', ayuda: '', alias: ['preciocaja', 'preciofardo', 'preciopresentacion'] },
  { id: 'presCodigo', titulo: 'Código de barras de esa presentación', ayuda: '', alias: ['codigocaja', 'codigofardo'] },
] as const;
type Campo = (typeof COLUMNAS)[number]['id'];
type Lector = (campo: Campo) => string;

export interface FilaImportada {
  // El número de fila que se ve en Excel.
  numero: number;
  // Se repite en cada reintento: la base no crea el producto dos veces.
  clave: string;
  nombre: string;
  categoria: string;
  producto: NuevoProducto;
  errores: string[];
  // Ya está en la empresa: no se vuelve a crear.
  existe: boolean;
}

interface Contexto { unidades: UnitRow[]; existentes: Producto[]; conPrecios: boolean; nuevaClave: () => string }

const plano = (t: string) => sinTildes(t).replace(/[^a-z0-9]/g, '');
const AFIRMATIVO = new Set(['si', 's', 'x', '1', 'yes', 'true', 'verdadero']);
const llaveNombre = (nombre: string, marca?: string | null) => `${plano(nombre)}|${plano(marca ?? '')}`;
// Como lo guarda la base (app.normalize_barcode): a un código de 12 cifras le pone un 0 al inicio.
const llaveCodigo = (t: string) => t.replace(/\s/g, '').toUpperCase().replace(/^\d{12}$/, '0$&');
// Excel en español guarda 18,50 en el CSV; y una fórmula deja 12.3456: el precio se cobra en centavos.
const enCentavos = (t: string) => {
  const conPunto = t.replace(/^(Q?\s*\d+),(\d{1,2})$/i, '$1.$2');
  return /^Q?\s*\d+\.\d{3,}$/i.test(conPunto) ? Number(conPunto.replace(/[Q\s]/gi, '')).toFixed(2) : conPunto;
};

function ubicarColumnas(titulos: string[]): Partial<Record<Campo, number>> {
  const lista = titulos.map(plano);
  const lugares: Partial<Record<Campo, number>> = {};
  COLUMNAS.forEach((c) => {
    const nombres: string[] = [plano(c.titulo), ...c.alias];
    const i = lista.findIndex((t) => nombres.includes(t));
    if (i >= 0) lugares[c.id] = i;
  });
  return lugares;
}

function formaDe(leer: Lector, unidades: UnitRow[]): { forma: FormaProducto; unidad: UnitRow | undefined } {
  const pedida = plano(leer('unidad')) || 'unidad';
  const unidad = unidades.find((u) => plano(u.code) === pedida || plano(u.name) === pedida || `${plano(u.code)}s` === pedida);
  const tipo: TipoProducto = unidad?.kind === 'peso' ? 'peso' : unidad?.kind === 'tiempo' ? 'servicio' : 'presentacion';
  return {
    unidad,
    forma: { ...FORMA_INICIAL, tipo, nombre: leer('nombre'), marca: leer('marca'), unidad: unidad?.code ?? 'unidad', sku: leer('sku'), minimo: leer('minimo'), vence: AFIRMATIVO.has(plano(leer('vence'))) },
  };
}

function presentacionesDe(leer: Lector, base: string): FilaPresentacion[] {
  const filas: FilaPresentacion[] = [{ clave: 'base', nombre: base, factor: '1', codigo: llaveCodigo(leer('codigo')), precio: enCentavos(leer('precio')), costo: '' }];
  const otra = { nombre: leer('presNombre'), factor: leer('presTrae'), codigo: llaveCodigo(leer('presCodigo')), precio: enCentavos(leer('presPrecio')) };
  if (Object.values(otra).some(Boolean)) filas.push({ clave: 'otra', ...otra, costo: '' });
  return filas;
}

const COLUMNA_DEL_ERROR: Record<string, string> = {
  nombre: 'Nombre', sku: 'Código interno', minimo: 'Existencia mínima', 'base.codigo': 'Código de barras', 'base.precio': 'Precio de venta',
  'otra.nombre': 'También se vende por', 'otra.factor': 'Trae', 'otra.codigo': 'Código de esa presentación', 'otra.precio': 'Precio de esa presentación',
};
const enTextos = (e: Errores) => Object.entries(e).map(([campo, aviso]) => (COLUMNA_DEL_ERROR[campo] ? `${COLUMNA_DEL_ERROR[campo]}: ${aviso}` : aviso));

function armarFila(leer: Lector, numero: number, c: Contexto): FilaImportada {
  const { forma, unidad } = formaDe(leer, c.unidades);
  const filas = presentacionesDe(leer, unidad?.name ?? 'Unidad');
  const errores = enTextos({ ...erroresQueEs(forma), ...erroresPresentaciones(filas), ...(c.conPrecios ? erroresPrecios(filas) : {}) });
  if (!unidad) errores.push(`Se vende por: «${leer('unidad')}» no es una unidad del sistema.`);
  if (leer('categoria').length > MAX_LETRAS_CATEGORIA) errores.push('Categoría: máximo 60 letras.');
  return { numero, clave: c.nuevaClave(), nombre: forma.nombre, categoria: leer('categoria'), producto: aNuevoProducto(forma, filas, c.conPrecios), errores, existe: false };
}

// Repetidos contra la empresa y dentro del mismo archivo.
function marcarRepetidos(filas: FilaImportada[], existentes: Producto[]): FilaImportada[] {
  const nombres = new Set(existentes.map((p) => llaveNombre(p.nombre, p.marca)));
  const codigos = new Map(existentes.flatMap((p) => p.presentaciones.flatMap((x) => x.codigos.map((k) => [llaveCodigo(k), `ya es de «${p.nombre}»`] as const))));
  const internos = new Map(existentes.flatMap((p) => [p.sku, ...p.sabores.map((s) => s.sku)].map((k) => [k.toUpperCase(), `ya es de «${p.nombre}»`] as const)));
  const enArchivo = new Map<string, number>();
  return filas.map((f) => {
    const llave = llaveNombre(f.nombre, f.producto.marca);
    if (f.nombre && nombres.has(llave)) return { ...f, existe: true, errores: [] };
    const errores = [...f.errores];
    const antes = enArchivo.get(llave);
    if (f.nombre && antes) errores.push(`Nombre: repetido, ya está en la fila ${antes}.`);
    else enArchivo.set(llave, f.numero);
    const revisar = (usados: Map<string, string>, valor: string | undefined, columna: string) => {
      if (!valor) return;
      const de = usados.get(valor);
      if (de) errores.push(`${columna}: ${valor} ${de}.`);
      else usados.set(valor, `ya está en la fila ${f.numero}`);
    };
    f.producto.presentaciones.forEach((x) => revisar(codigos, x.codigo, 'Código de barras'));
    revisar(internos, f.producto.sku, 'Código interno');
    return { ...f, errores };
  });
}

export function leerProductos(tabla: Tabla, contexto: Contexto): FilaImportada[] {
  const inicio = tabla.slice(0, FILAS_PARA_TITULOS).findIndex((f) => ubicarColumnas(f).nombre !== undefined);
  if (inicio < 0) throw new Error('No se encontró la columna «Nombre». Use la plantilla o ponga los títulos en la primera fila.');
  const lugares = ubicarColumnas(tabla[inicio] ?? []);
  const filas = tabla.flatMap((valores, i) => {
    if (i <= inicio || !valores.some(Boolean)) return [];
    const leer: Lector = (campo) => valores[lugares[campo] ?? -1] ?? '';
    return COLUMNAS.some((c) => leer(c.id)) ? [armarFila(leer, i + 1, contexto)] : [];
  });
  if (filas.length === 0) throw new Error('El archivo no tiene productos. Llene una fila por producto, debajo de los títulos.');
  if (filas.length > MAX_FILAS_ARCHIVO) throw new Error(`El archivo tiene ${filas.length} productos. Suba hasta ${MAX_FILAS_ARCHIVO} por vez.`);
  return marcarRepetidos(filas, contexto.existentes);
}

export const listas = (filas: FilaImportada[]) => filas.filter((f) => !f.existe && f.errores.length === 0);
export const llaveCategoria = plano;
