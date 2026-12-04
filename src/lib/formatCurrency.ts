/**
 * formatCurrency.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Formato único de montos: Q1,250.00.
 *
 * POR QUÉ EXISTE: La Definición de Terminado (§7) exige este formato
 *            en toda la app. Si cada componente formateara a su
 *            manera, tendríamos "Q 1250", "Q1.250,00" y "GTQ 1,250".
 * ---------------------------------------------------------------
 */
import { AMOUNT_DECIMALS } from './constants';

// en-US da coma de miles y punto decimal, que es como se escriben los
// quetzales en Guatemala.
const formatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: AMOUNT_DECIMALS,
  maximumFractionDigits: AMOUNT_DECIMALS,
});

const shortFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatCurrency(amount: number): string {
  const sign = amount < 0 ? '−' : '';
  return `${sign}Q${formatter.format(Math.abs(amount))}`;
}

// Monto con signo explícito para listas de movimientos: +Q350.00 / −Q45.00.
export function formatSignedCurrency(amount: number, isIncome: boolean): string {
  return `${isIncome ? '+' : '−'}Q${formatter.format(Math.abs(amount))}`;
}

// Versión sin decimales para frases: "Te sobraron Q300".
export function formatCurrencyShort(amount: number): string {
  return `Q${shortFormatter.format(Math.round(Math.abs(amount)))}`;
}

// La coma solo separa miles ("1,250.50"). "88,50" o "1,5" no se adivinan:
// quitarle la coma daba Q8,850 o 15 (prueba de errores con Codex).
const CON_MILES = /^\d{1,3}(,\d{3})+(\.\d*)?$/;
const sinQ = (texto: string) => texto.replace(/[Q\s]/gi, '');
export const comaMalPuesta = (texto: string) => sinQ(texto).includes(',') && !CON_MILES.test(sinQ(texto));
export const AVISO_COMA = 'Para los centavos o decimales usá punto: 88.50, no 88,50.';

// Cantidad escrita ("1,200", "2.5") → número positivo; null si no se entiende.
export function leerNumero(texto: string): number | null {
  if (comaMalPuesta(texto)) return null;
  const n = Number(sinQ(texto).replace(/,/g, ''));
  return texto.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

// Lo que el usuario escribe en un campo de monto ("1,250.50", "Q300")
// → número. null si no es un monto válido. Redondea a centavos.
export function leerMonto(texto: string): number | null {
  if (comaMalPuesta(texto)) return null;
  const limpio = sinQ(texto).replace(/,/g, '');
  if (limpio === '' || !/^\d+(\.\d{0,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100) / 100;
}

// Mientras se escribe: deja solo números y un punto, máximo 2 decimales, y
// pone las comas de miles ("3000" → "3,000"; "1250.5" → "1,250.5").
export function escribirMonto(texto: string): string {
  const limpio = texto.replace(/[^\d.]/g, '');
  const [entero = '', ...resto] = limpio.split('.');
  const enteroSinCeros = entero.replace(/^0+(?=\d)/, '');
  const conComas = enteroSinCeros.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (resto.length === 0) return conComas;
  return `${conComas || '0'}.${resto.join('').slice(0, 2)}`;
}
