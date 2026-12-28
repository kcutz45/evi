/**
 * leerTabla.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Convierte un archivo de Excel (.xlsx) o CSV en filas de texto,
 *            tal como se ven en la primera hoja.
 *
 * POR QUÉ EXISTE: La subida de productos trabaja con textos; aquí queda lo
 *            propio de cada formato (textos compartidos, tildes de Windows,
 *            punto y coma del Excel en español).
 *
 * DEPENDE DE: lib/excel/leerZip.ts
 * USADO EN:   hooks/useImportarProductos.ts
 * ---------------------------------------------------------------
 */
import { abrirZip, type Zip } from './leerZip';

export type Tabla = string[][];

const MAX_BYTES = 8 * 1024 * 1024;
/** Un número de Excel es exacto hasta 15 cifras: 18.499999999999996 es 18.5. */
const CIFRAS_EXACTAS = 15;
/** Más allá de esta columna no hay datos de un producto. */
const MAX_COLUMNAS = 60;

const xml = (texto: string) => new DOMParser().parseFromString(texto, 'application/xml');
const hijos = (n: Document | Element, etiqueta: string) => Array.from(n.getElementsByTagNameNS('*', etiqueta));
const texto = (n: Element) => hijos(n, 't').filter((t) => t.parentElement?.localName !== 'rPh').map((t) => t.textContent ?? '').join('');

function columnaDe(referencia: string): number {
  const letras = /^[A-Z]+/.exec(referencia)?.[0] ?? '';
  return Array.from(letras).reduce((a, l) => a * 26 + l.charCodeAt(0) - 64, 0) - 1;
}

function valorDe(celda: Element, compartidos: string[]): string {
  const tipo = celda.getAttribute('t');
  if (tipo === 'inlineStr') return texto(celda);
  const crudo = hijos(celda, 'v')[0]?.textContent ?? '';
  if (tipo === 's') return compartidos[Number(crudo)] ?? '';
  if (tipo === 'e') return '';
  if (tipo === 'b') return crudo === '1' ? 'Sí' : 'No';
  if (tipo === 'str' || crudo === '') return crudo;
  return String(Number(Number(crudo).toPrecision(CIFRAS_EXACTAS)));
}

async function rutaPrimeraHoja(zip: Zip): Promise<string> {
  const [libro, enlaces] = await Promise.all([zip('xl/workbook.xml'), zip('xl/_rels/workbook.xml.rels')]);
  const hoja = libro ? hijos(xml(libro), 'sheet')[0] : undefined;
  const id = Array.from(hoja?.attributes ?? []).find((a) => a.localName === 'id' && a.name !== 'id')?.value;
  const destino = enlaces ? hijos(xml(enlaces), 'Relationship').find((r) => r.getAttribute('Id') === id)?.getAttribute('Target') : null;
  if (!destino) return 'xl/worksheets/sheet1.xml';
  return destino.startsWith('/') ? destino.slice(1) : `xl/${destino}`;
}

async function leerXlsx(datos: ArrayBuffer): Promise<Tabla> {
  const zip = abrirZip(datos);
  const [hoja, comunes] = await Promise.all([rutaPrimeraHoja(zip).then(zip), zip('xl/sharedStrings.xml')]);
  if (!hoja) throw new Error('El archivo no tiene hojas con datos.');
  const compartidos = comunes ? hijos(xml(comunes), 'si').map(texto) : [];
  const tabla: Tabla = [];
  hijos(xml(hoja), 'row').forEach((fila, i) => {
    const valores: string[] = [];
    hijos(fila, 'c').forEach((c, j) => {
      const col = c.getAttribute('r') ? columnaDe(c.getAttribute('r') ?? '') : j;
      if (col < MAX_COLUMNAS) valores[col] = valorDe(c, compartidos).trim();
    });
    // La fila guarda su número real: los avisos dicen la misma fila que se ve en Excel.
    tabla[Number(fila.getAttribute('r') ?? i + 1) - 1] = Array.from(valores, (v) => v ?? '');
  });
  return Array.from(tabla, (f) => f ?? []);
}

// Excel en español guarda el CSV con «;» y, a veces, con las tildes de Windows.
function decodificar(datos: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(datos);
  } catch {
    return new TextDecoder('windows-1252').decode(datos);
  }
}

export function leerCsv(contenido: string): Tabla {
  const primera = contenido.split(/\r?\n/, 1)[0] ?? '';
  const separador = [';', '\t', ','].reduce((a, s) => (primera.split(s).length > primera.split(a).length ? s : a), ',');
  const tabla: Tabla = [[]];
  let celda = '';
  let entreComillas = false;
  const cerrarCelda = () => { tabla[tabla.length - 1]?.push(celda.trim()); celda = ''; };
  for (let i = 0; i < contenido.length; i += 1) {
    const c = contenido.charAt(i);
    if (c === '"' && entreComillas && contenido[i + 1] === '"') { celda += '"'; i += 1; }
    else if (c === '"') entreComillas = !entreComillas;
    else if (entreComillas) celda += c;
    else if (c === separador) cerrarCelda();
    else if (c === '\n') { cerrarCelda(); tabla.push([]); }
    else if (c !== '\r') celda += c;
  }
  cerrarCelda();
  return tabla;
}

export async function leerTabla(archivo: File): Promise<Tabla> {
  if (archivo.size > MAX_BYTES) throw new Error('El archivo pesa más de 8 MB. Divídalo en varios.');
  const nombre = archivo.name.toLowerCase();
  if (nombre.endsWith('.xls')) throw new Error('Es un Excel antiguo (.xls). Ábralo y guárdelo como .xlsx.');
  if (nombre.endsWith('.xlsx') || nombre.endsWith('.xlsm')) return leerXlsx(await archivo.arrayBuffer());
  if (nombre.endsWith('.csv') || nombre.endsWith('.txt')) return leerCsv(decodificar(await archivo.arrayBuffer()).replace(/^\uFEFF/, ''));
  throw new Error('Elija un archivo de Excel (.xlsx) o CSV.');
}
