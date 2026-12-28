/**
 * leerZip.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lee los archivos de texto que van dentro de un .xlsx (que es
 *            un .zip), sin librerías: el navegador ya sabe descomprimir.
 *
 * POR QUÉ EXISTE: Subir productos desde Excel (dueño, 27-dic-2026) sin
 *            agregar una dependencia al proyecto.
 *
 * USADO EN:   lib/excel/leerTabla.ts
 * ---------------------------------------------------------------
 */
const FIN_DIRECTORIO = 0x06054b50;
const ENTRADA = 0x02014b50;
const TAMANO_FIN = 22;
const TAMANO_ENTRADA = 46;
const TAMANO_LOCAL = 30;
/** El comentario final de un zip mide a lo sumo 65 535 bytes. */
const MAX_COMENTARIO = 65535;
/** Una hoja descomprimida de más de 60 MB trabaría el teléfono. */
const MAX_DESCOMPRIMIDO = 60 * 1024 * 1024;
const COMPRIMIDO = 8;

interface Entrada { metodo: number; bytes: number; tamano: number; lugar: number }
export type Zip = (nombre: string) => Promise<string | null>;

function buscarFin(v: DataView): number {
  const hasta = Math.max(0, v.byteLength - TAMANO_FIN - MAX_COMENTARIO);
  for (let i = v.byteLength - TAMANO_FIN; i >= hasta; i -= 1) {
    if (v.getUint32(i, true) === FIN_DIRECTORIO) return i;
  }
  throw new Error('El archivo está dañado o no es de Excel.');
}

function leerDirectorio(datos: ArrayBuffer): Map<string, Entrada> {
  const v = new DataView(datos);
  const fin = buscarFin(v);
  const total = v.getUint16(fin + 10, true);
  const entradas = new Map<string, Entrada>();
  let p = v.getUint32(fin + 16, true);
  for (let i = 0; i < total && v.getUint32(p, true) === ENTRADA; i += 1) {
    const largo = v.getUint16(p + 28, true);
    const nombre = new TextDecoder().decode(new Uint8Array(datos, p + TAMANO_ENTRADA, largo));
    entradas.set(nombre, { metodo: v.getUint16(p + 10, true), bytes: v.getUint32(p + 20, true), tamano: v.getUint32(p + 24, true), lugar: v.getUint32(p + 42, true) });
    p += TAMANO_ENTRADA + largo + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return entradas;
}

async function descomprimir(datos: ArrayBuffer, e: Entrada): Promise<string> {
  if (e.tamano > MAX_DESCOMPRIMIDO) throw new Error('El archivo es demasiado grande. Divídalo en varios.');
  const v = new DataView(datos);
  const inicio = e.lugar + TAMANO_LOCAL + v.getUint16(e.lugar + 26, true) + v.getUint16(e.lugar + 28, true);
  const contenido = new Blob([new Uint8Array(datos, inicio, e.bytes)]);
  if (e.metodo !== COMPRIMIDO) return contenido.text();
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no abre archivos de Excel. Actualícelo o guarde el archivo como CSV.');
  return new Response(contenido.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}

export function abrirZip(datos: ArrayBuffer): Zip {
  const entradas = leerDirectorio(datos);
  return async (nombre) => {
    const e = entradas.get(nombre);
    return e ? descomprimir(datos, e) : null;
  };
}
