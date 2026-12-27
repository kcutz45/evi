/**
 * busquedaTolerante.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Encontrar un producto aunque se escriba sin tildes o con las
 *            faltas más comunes (s/c/z, b/v, h, ll/y, letras dobles).
 *
 * POR QUÉ EXISTE: pos_search exige la tilde exacta: «acetaminofen» no
 *            encontraba «Acetaminofén» y el cajero quedaba trabado
 *            (simulación del 27-dic-2026).
 *
 * DEPENDE DE: lib/catalogo.ts
 * USADO EN:   hooks/useBuscadorVenta.ts
 * ---------------------------------------------------------------
 */
import { sinTildes } from '@/lib/catalogo';

export interface NombreProducto { id: string; nombre: string; marca: string | null }

const MAX_PARECIDOS = 12;

// Dos palabras que suenan igual quedan escritas igual.
export function comoSuena(texto: string): string {
  return sinTildes(texto)
    .replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'g')
    .replace(/c(?=[ei])/g, 's').replace(/g(?=[ei])/g, 'j')
    .replace(/ch/g, '#').replace(/ll/g, 'y').replace(/h/g, '')
    .replace(/z/g, 's').replace(/v/g, 'b').replace(/c/g, 'k')
    .replace(/([a-z])\1+/g, '$1');
}

/** Todas las palabras escritas deben estar en el nombre o la marca, en cualquier orden. */
export function parecidos(catalogo: NombreProducto[], texto: string): string[] {
  const palabras = comoSuena(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  return catalogo
    .filter((p) => { const donde = comoSuena(`${p.nombre} ${p.marca ?? ''}`); return palabras.every((w) => donde.includes(w)); })
    .slice(0, MAX_PARECIDOS)
    .map((p) => p.id);
}
